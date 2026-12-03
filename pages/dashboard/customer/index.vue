<script setup lang="ts">
import { watch, onMounted, ref, computed, nextTick } from 'vue'
import FormCustomerInstallation from './FormCustomerInstallation.vue'
import FormAddComponent from './FormAddCustomer.vue'
import CustomerDetailModal from './CustomerDetailModal.vue'
import CustomerMap from '@/components/dashboard/customer/CustomerMap.vue'
import CustomerDeleteConfirmationModal from '@/components/CustomerDeleteConfirmationModal.vue'
import LucideIcon from '@/components/LucideIcon.vue'
import BroadcastFeature from '@/components/BroadcastFeature.vue'
import { customerAdminApi } from '@/api/admin/customer'
import { invoiceAdminApi } from '@/api/admin/invoice'
import { useNotification } from '@/composables/useNotification'
import { useNavigationContext } from '@/composables/useNavigationContext'
// Set page title
useHead({
  title: "Customer Management - CRM System",
});

// Watch for route changes to reset modal state
const route = useRoute();
watch(
  () => route.path,
  (newPath, oldPath) => {
    // Reset modal state when navigating away from customer index page
    if (
      oldPath === "/dashboard/customer" &&
      newPath !== "/dashboard/customer"
    ) {
      showInstallationModal.value = false;
      modalData.value = { isEdit: false, data: null };
    }
  }
);

// Simple modal state (declared early for use in watch)
const showInstallationModal = ref(false);
const modalData = ref({ isEdit: false, data: null as any });

// Setup installation report modal dialog panel sizing
const setupInstallationModal = () => {
  const dialogPanels = document.querySelectorAll('[id^="headlessui-dialog-panel"]')
  dialogPanels.forEach((panel) => {
    // Check if this panel contains our installation report modal content
    if (panel.querySelector('.installation-card')) {
      // Add unique attribute to identify this modal
      panel.setAttribute('data-installation-report-modal', 'true')
    }
  })
}

// Watch for modal opening to setup dialog panel
watch(showInstallationModal, (isOpen) => {
  if (isOpen) {
    nextTick(() => {
      setupInstallationModal()
      
      // Use MutationObserver to catch dynamically added dialog panels
      const observer = new MutationObserver(() => {
        setupInstallationModal()
      })
      
      observer.observe(document.body, {
        childList: true,
        subtree: true
      })
      
      // Cleanup observer after a delay
      setTimeout(() => {
        observer.disconnect()
      }, 1000)
    })
  }
})

// Listen for global modal clear events and load data
onMounted(async () => {
  // Load data after component is mounted to ensure notification system is ready
  await getData();
  
  window.addEventListener("clear-all-modals", () => {
    showInstallationModal.value = false;
    modalData.value = { isEdit: false, data: null };
  });
  
  // Also check immediately
  nextTick(() => {
    setupInstallationModal()
    
    // Use MutationObserver for dynamic content
    const observer = new MutationObserver(() => {
      setupInstallationModal()
    })
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    })
  })
});

let customer = ref<any[]>([]);
let installationReports = ref<any[]>([]);
let invoices = ref<any[]>([]);
const isLoading = ref(false);

// Real-time device status cache
const deviceStatusCache = ref<
  Map<string, { status: string; timestamp: number }>
>(new Map());

// Get device connection status (now using real-time Mikrotik data)
function getDeviceConnectionStatus(device: any) {
  if (!device) return "off";

  // Check if device has IP address for Mikrotik lookup
  if (!device.ip_static) {
    return "off";
  }

  // Check cache first (cache for 30 seconds)
  const cacheKey = device.ip_static;
  const cached = deviceStatusCache.value.get(cacheKey);
  const now = Date.now();

  if (cached && now - cached.timestamp < 30000) {
    return cached.status;
  }

  // For now, use mock status based on IP (same logic as fetchRealTimeDeviceStatus)
  // TODO: Implement actual Mikrotik API call here
  const status = device.ip_static.includes("10.10.20") ? "up" : "down";

  // Debug logging
  console.log(`[Device Status] IP: ${device.ip_static} → Status: ${status}`);

  // Cache the result
  deviceStatusCache.value.set(cacheKey, { status, timestamp: now });

  return status;
}

// Function to fetch real-time status from Mikrotik (placeholder for future implementation)
async function fetchRealTimeDeviceStatus(device: any) {
  if (!device?.ip_static) return "off";

  try {
    // TODO: Implement actual Mikrotik API call
    // const response = await mikrotikAdminApi().getDeviceStatus(device.ip_static)
    // return response.status || 'unknown'

    // For now, return a mock status based on IP
    const mockStatus = device.ip_static.includes("10.10.20") ? "up" : "down";

    // Update cache
    deviceStatusCache.value.set(device.ip_static, {
      status: mockStatus,
      timestamp: Date.now(),
    });

    return mockStatus;
  } catch (error) {
    console.error("Failed to fetch device status:", error);
    return "unknown";
  }
}

// Function to get customer's device status
function getCustomerDeviceStatus(customer: any) {
  if (!customer.hasInstallationReport) return "off";

  // Find the customer's installation reports
  const customerReports = installationReports.value.filter(
    (report: any) => report.customer_id === customer.id
  );

  if (customerReports.length === 0) return "off";

  // Get all unique IP addresses from customer's reports
  const uniqueIPs = [
    ...new Set(
      customerReports
        .filter((report: any) => report.ip_static)
        .map((report: any) => report.ip_static)
    ),
  ];

  if (uniqueIPs.length === 0) return "off";

  // Check status of all devices
  const deviceStatuses = uniqueIPs.map((ip) =>
    getDeviceConnectionStatus({ ip_static: ip })
  );

  // Debug logging
  console.log(
    `[Customer Status] Customer: ${customer.name}, IPs: ${uniqueIPs.join(
      ", "
    )}, Statuses: ${deviceStatuses.join(", ")}`
  );

  // Determine overall status
  const hasUp = deviceStatuses.includes("up");
  const hasDown = deviceStatuses.includes("down");
  const hasUnknown = deviceStatuses.includes("unknown");

  // Mixed status: some up, some down
  if (hasUp && hasDown) return "mixed";

  // All down
  if (hasDown && !hasUp) return "down";

  // All up
  if (hasUp && !hasDown) return "up";

  // All unknown
  if (hasUnknown && !hasUp && !hasDown) return "unknown";

  // Default fallback
  return "off";
}

type Customer = {
  id: string;
  name: string;
  phone: string;
  address: string;
  area_code: string;
  gmaps_link: string;
  packet_internet: string;
  hasInstallationReport?: boolean;
  installationReportCount?: number;
  is_internet?: string;
  is_collaborator?: string;
  is_terminal?: boolean; // Whether this customer has a terminal installation (is_terminal = 'yes')
  // NEW: Product-related fields from installation reports
  products?: Array<{
    id: string;
    name: string;
    description: string;
    price: number;
    downloadSpeed: number;
    uploadSpeed: number;
  }>;
  product_names?: string[];
  product_name?: string;
  product_count?: number;
  // NEW: Invoice-related fields
  hasUnpaidInvoice?: boolean;
  hasPendingInvoice?: boolean;
  unpaidInvoiceCount?: number;
  pendingInvoiceCount?: number;
  totalUnpaidPendingInvoices?: number;
};

type DropdownItem = {
  label: string;
  icon: string;
  click: () => void;
  disabled?: boolean;
};

async function getData() {
  isLoading.value = true;
  try {
    // Parallelize all API calls for faster loading
    const [customersResponse, installationReportsResponse, invoicesResponse] = await Promise.all([
      customerAdminApi().getAllCustomers(),
      customerAdminApi().getInstallationReportComplete().catch(err => {
        console.error("Failed to load installation reports:", err);
        return { data: [] };
      }),
      invoiceAdminApi().getAllInvoices().catch(err => {
        console.error("Failed to load invoices:", err);
        return { data: [] };
      })
    ]);

    // Process customers data
    customersResponse.data.forEach((customer: any) => {
      customer.number = customersResponse.data.indexOf(customer) + 1;
      customer.area_name =
        customer.area.name_city +
        "-" +
        customer.area.name_subdistrict +
        "-" +
        customer.area.name_village;
      customer.gmaps_link =
        "https://www.google.com/maps/place/" +
        customer.latitude +
        "," +
        customer.longitude;
    });

    customer.value = [...customersResponse.data];
    installationReports.value = installationReportsResponse.data || [];
    invoices.value = invoicesResponse.data || [];

    // Update customer data with installation report status
    customer.value.forEach((customerItem: any) => {
      const customerReports = installationReports.value.filter(
        (report: any) => report.customer_id === customerItem.id
      );
      const reportCount = customerReports.length;
      customerItem.hasInstallationReport = reportCount > 0;
      customerItem.installationReportCount = reportCount;

      // Check if customer has any terminal installation (is_terminal = 'yes')
      customerItem.is_terminal = customerReports.some(
        (report: any) => report.is_terminal === "yes"
      );
    });

    // Update packet internet information from installation reports
    updatePacketInternetInfo();

    // Update customer data with invoice status
    customer.value.forEach((customerItem: any) => {
      const customerInvoices = invoices.value.filter(
        (invoice: any) => invoice.customer_id === customerItem.id
      );

      const unpaidInvoices = customerInvoices.filter(
        (invoice: any) => invoice.status === "unpaid"
      );
      const pendingInvoices = customerInvoices.filter(
        (invoice: any) => invoice.status === "pending"
      );

      customerItem.hasUnpaidInvoice = unpaidInvoices.length > 0;
      customerItem.hasPendingInvoice = pendingInvoices.length > 0;
      customerItem.unpaidInvoiceCount = unpaidInvoices.length;
      customerItem.pendingInvoiceCount = pendingInvoices.length;
      customerItem.totalUnpaidPendingInvoices =
        unpaidInvoices.length + pendingInvoices.length;
    });

    // Defer device status refresh to after initial render (non-blocking)
    nextTick(() => {
      refreshDeviceStatuses().catch(err => {
        console.error("Failed to refresh device statuses:", err);
      });
    });
  } catch (err) {
    console.error("Error loading customers:", err);
    // Only show notification if it's available
    if (notification && notification.error) {
      notification.error("Error", String(err));
    }
  } finally {
    isLoading.value = false;
  }
}

// Function to refresh all device statuses
async function refreshDeviceStatuses() {
  if (!installationReports.value.length) return;

  const statusPromises = installationReports.value
    .filter((report: any) => report.ip_static)
    .map((report: any) =>
      fetchRealTimeDeviceStatus({ ip_static: report.ip_static })
    );

  try {
    await Promise.all(statusPromises);
    console.log("Device statuses refreshed for customer list");
  } catch (error) {
    console.error("Failed to refresh device statuses:", error);
  }
}

async function loadInstallationReports() {
  try {
    console.log("🔍 [DEBUG] Loading installation reports...");
    const response = await customerAdminApi().getInstallationReportComplete();
    installationReports.value = response.data || [];

    console.log("🔍 [DEBUG] Installation reports loaded:", {
      totalReports: installationReports.value.length,
      sampleReport: installationReports.value[0],
      allReports: installationReports.value,
    });

    // Update customer data with installation report status (for display purposes only)
    customer.value.forEach((customerItem: any) => {
      const customerReports = installationReports.value.filter(
        (report: any) => report.customer_id === customerItem.id
      );
      const reportCount = customerReports.length;
      customerItem.hasInstallationReport = reportCount > 0;
      customerItem.installationReportCount = reportCount;

      // Check if customer has any terminal installation (is_terminal = 'yes')
      customerItem.is_terminal = customerReports.some(
        (report: any) => report.is_terminal === "yes"
      );

      if (reportCount > 0) {
        console.log(
          `🔍 [DEBUG] Customer ${customerItem.name} has ${reportCount} installation reports:`,
          customerReports
        );
      }
    });

    // Refresh device statuses after loading installation reports (non-blocking)
    refreshDeviceStatuses().catch(err => {
      console.error("Failed to refresh device statuses:", err);
    });
  } catch (error) {
    console.error("❌ [ERROR] Failed to load installation reports:", error);
    // Set all customers as not having installation reports if API fails
    customer.value.forEach((customerItem: any) => {
      customerItem.hasInstallationReport = false;
      customerItem.installationReportCount = 0;
    });
  }
}

// NEW: Function to update packet internet information from installation reports
function updatePacketInternetInfo() {
  customer.value.forEach((customerItem: any) => {
    // Get all installation reports for this customer
    const customerReports = installationReports.value.filter(
      (report: any) => report.customer_id === customerItem.id
    );

    if (customerReports.length > 0) {
      // Get unique product names from installation reports
      const uniqueProducts = new Set<string>();
      const products: Array<{
        id: string;
        name: string;
        description: string;
        price: number;
        downloadSpeed: number;
        uploadSpeed: number;
      }> = [];

      customerReports.forEach((report: any) => {
        if (report.product_name && !uniqueProducts.has(report.product_id)) {
          uniqueProducts.add(report.product_id);
          products.push({
            id: report.product_id,
            name: report.product_name,
            description: report.product_description,
            price: report.product_price,
            downloadSpeed: report.download_speed_mbps,
            uploadSpeed: report.upload_speed_mbps,
          });
        }
      });

      // Update customer with product information
      customerItem.products = products;
      customerItem.product_names = products.map((p: any) => p.name);
      customerItem.product_name =
        products.length > 0 ? products[0].name : "No Package";
      customerItem.product_count = products.length;
    } else {
      // No installation reports, no product information
      customerItem.products = [];
      customerItem.product_names = [];
      customerItem.product_name = "No Package";
      customerItem.product_count = 0;
    }
  });
}

// NEW: Function to load invoices and mark customers with unpaid/pending invoices
async function loadInvoices() {
  try {
    console.log("🔍 [DEBUG] Loading invoices...");
    const response = await invoiceAdminApi().getAllInvoices();
    invoices.value = response.data || [];

    console.log("🔍 [DEBUG] Invoices loaded:", {
      totalInvoices: invoices.value.length,
      sampleInvoice: invoices.value[0],
    });

    // Update customer data with invoice status
    customer.value.forEach((customerItem: any) => {
      // Get all invoices for this customer
      const customerInvoices = invoices.value.filter(
        (invoice: any) => invoice.customer_id === customerItem.id
      );

      // Filter unpaid and pending invoices
      const unpaidInvoices = customerInvoices.filter(
        (invoice: any) => invoice.status === "unpaid"
      );
      const pendingInvoices = customerInvoices.filter(
        (invoice: any) => invoice.status === "pending"
      );

      // Update customer with invoice information
      customerItem.hasUnpaidInvoice = unpaidInvoices.length > 0;
      customerItem.hasPendingInvoice = pendingInvoices.length > 0;
      customerItem.unpaidInvoiceCount = unpaidInvoices.length;
      customerItem.pendingInvoiceCount = pendingInvoices.length;
      customerItem.totalUnpaidPendingInvoices =
        unpaidInvoices.length + pendingInvoices.length;

      if (customerItem.totalUnpaidPendingInvoices > 0) {
        console.log(
          `🔍 [DEBUG] Customer ${customerItem.name} has ${customerItem.totalUnpaidPendingInvoices} unpaid/pending invoices:`,
          {
            unpaid: customerItem.unpaidInvoiceCount,
            pending: customerItem.pendingInvoiceCount,
          }
        );
      }
    });
  } catch (error) {
    console.error("❌ [ERROR] Failed to load invoices:", error);
    // Set all customers as having no unpaid/pending invoices if API fails
    customer.value.forEach((customerItem: any) => {
      customerItem.hasUnpaidInvoice = false;
      customerItem.hasPendingInvoice = false;
      customerItem.unpaidInvoiceCount = 0;
      customerItem.pendingInvoiceCount = 0;
      customerItem.totalUnpaidPendingInvoices = 0;
    });
  }
}

async function deleteData(id: string) {
  try {
    const response = await customerAdminApi().deleteCustomer(id);
    await getData();
    if (notification && notification.success) {
      notification.success("Success", response.message);
    }
  } catch (err) {
    console.error("Error deleting customer:", err);

    // Enhanced error handling for installation report validation
    let errorMessage = String(err);
    if (errorMessage.includes("installation report(s) are associated")) {
      errorMessage =
        errorMessage +
        '\n\n💡 Tip: You can either:\n• Delete the installation reports first using the "Delete Installation Report" feature\n• Use "Delete with Related Records" to remove everything at once';
    }

    if (notification && notification.error) {
      notification.error("Cannot Delete Customer", errorMessage);
    }
  }
}

// Enhanced delete with confirmation
const showDeleteModal = ref(false);
const deleteCustomerId = ref<string | null>(null);
const deleteCustomerName = ref("");
const deleteCustomerPhone = ref("");

function openDeleteConfirmation(customer: Customer) {
  deleteCustomerId.value = customer.id;
  deleteCustomerName.value = customer.name;
  deleteCustomerPhone.value = customer.phone;
  showDeleteModal.value = true;
}

function closeDeleteModal() {
  showDeleteModal.value = false;
  deleteCustomerId.value = null;
  deleteCustomerName.value = "";
  deleteCustomerPhone.value = "";
}

function onCustomerDeleted() {
  getData(); // Refresh the customer list
}

const columns = [
  {
    key: "number",
    label: "Number",
  },
  {
    key: "name",
    label: "Name",
  },
  {
    key: "phone",
    label: "Phone",
  },
  {
    key: "status",
    label: "Status",
  },
  {
    key: "address",
    label: "Address",
  },
  {
    key: "area_name",
    label: "Area Code",
  },
  {
    key: "product_name",
    label: "Packet Internet",
  },
  {
    key: "customer_type",
    label: "Customer Type",
  },
  {
    key: "actions",
    label: "Actions",
  },
];

const q = ref("");
const statusFilter = ref("all"); // Device status filter: 'all', 'down', 'mixed', 'up', 'unknown', 'off'
const invoiceFilter = ref("all"); // Invoice status filter: 'all', 'unpaid', 'pending', 'unpaid_pending'
const areaFilter = ref("all");

function getCustomerAreaKey(customer: any): string {
  const area = customer?.area;
  const areaId = area?.id ?? customer?.area_id;
  if (areaId !== null && areaId !== undefined && String(areaId).trim()) {
    return `id:${areaId}`;
  }

  const areaCode = area?.code_name ?? customer?.area_code;
  if (areaCode && String(areaCode).trim()) {
    return `code:${String(areaCode).trim().toLowerCase()}`;
  }

  const cityName = area?.name_city;
  if (cityName && String(cityName).trim()) {
    return `name:${String(cityName).trim().toLowerCase()}`;
  }

  return "unknown";
}

const customerAreaOptions = computed(() => {
  const options = new Map<string, string>();

  customer.value.forEach((customerItem: any) => {
    const key = getCustomerAreaKey(customerItem);
    if (key === "unknown") return;

    const area = customerItem.area;
    const label =
      [area?.name_city, area?.name_subdistrict, area?.name_village]
        .filter(Boolean)
        .join(" - ") ||
      area?.code_name ||
      customerItem.area_code;
    if (label && !options.has(key)) options.set(key, label);
  });

  return Array.from(options, ([value, label]) => ({ value, label })).sort(
    (first, second) => first.label.localeCompare(second.label, "id")
  );
});

const customersWithoutAreaCount = computed(
  () => customer.value.filter((customerItem: any) => getCustomerAreaKey(customerItem) === "unknown").length
);

const filteredCustomers = computed(() => {
  // Return empty array if data is not loaded yet
  if (!customer.value || customer.value.length === 0) {
    return [];
  }

  let dataToShow = customer.value;
  const searchTerm = q.value.trim().toLowerCase();

  // Apply search filter if query exists
  if (searchTerm) {
    dataToShow = customer.value.filter((customer) => {
      return Object.values(customer).some((value) => {
        return String(value).toLowerCase().includes(searchTerm);
      });
    });
  }

  // Filter out any invalid/null/undefined rows
  dataToShow = dataToShow.filter((customer) => customer != null && typeof customer === 'object');

  if (areaFilter.value !== "all") {
    dataToShow = dataToShow.filter(
      (customer) => getCustomerAreaKey(customer) === areaFilter.value
    );
  }

  // Apply device status filter
  if (statusFilter.value !== "all") {
    dataToShow = dataToShow.filter((customer) => {
      if (!customer) return false;
      const customerStatus = getCustomerDeviceStatus(customer);
      return customerStatus === statusFilter.value;
    });
  }

  // Apply invoice status filter
  if (invoiceFilter.value !== "all") {
    dataToShow = dataToShow.filter((customer) => {
      if (!customer) return false;
      if (invoiceFilter.value === "unpaid") {
        return customer.hasUnpaidInvoice === true;
      } else if (invoiceFilter.value === "pending") {
        return customer.hasPendingInvoice === true;
      } else if (invoiceFilter.value === "unpaid_pending") {
        return (
          customer.hasUnpaidInvoice === true ||
          customer.hasPendingInvoice === true
        );
      }
      return true;
    });
  }

  // Sort customers: down devices first, then mixed, then by name
  if (!dataToShow || dataToShow.length === 0) {
    return [];
  }

  return [...dataToShow].sort((a: any, b: any) => {
    // Safety check for null/undefined
    if (!a || !b) return 0;
    
    const aStatus = getCustomerDeviceStatus(a);
    const bStatus = getCustomerDeviceStatus(b);

    // Priority order: down > mixed > up > unknown > off
    const statusPriority = { down: 0, mixed: 1, up: 2, unknown: 3, off: 4 };
    const aPriority = statusPriority[aStatus] ?? 4;
    const bPriority = statusPriority[bStatus] ?? 4;

    // If different priorities, sort by priority
    if (aPriority !== bPriority) {
      return aPriority - bPriority;
    }

    // If same priority, sort by name
    if (!a.name || !b.name) return 0;
    return a.name.localeCompare(b.name);
  });
});

const rows = computed(() => {
  return filteredCustomers.value.map((customer, index) => ({
    ...customer,
    number: index + 1,
  }));
});

const isOpen = ref(false);
const showDetailModal = ref(false);
const selectedCustomerId = ref<string | null>(null);

const items = (row: Customer) => {
  const baseItems: DropdownItem[][] = [
    [
      {
        label: "View Detail Customer",
        icon: "eye-20-solid",
        click: () => OpenCustomerDetailModal(row.id),
      },
      {
        label: "Edit",
        icon: "pencil-square-20-solid",
        click: () => OpenModalAddCustomer(true, row),
      },
    ],
  ];

  // Only show "Add Report Installation" for internet customers (not collaborator-only)
  if (row.is_internet === "yes") {
    baseItems.push([
      {
        label: row.hasInstallationReport
          ? "Add Another Installation"
          : "Add Installation Report",
        icon: "archive-box-20-solid",
        click: () => OpenModalReportInstallation(true, row),
      },
    ]);
  } else if (row.is_collaborator === "yes" && row.is_internet !== "yes") {
    // Show disabled option for collaborator-only customers
    baseItems.push([
      {
        label: "Installation Report (Not Available)",
        icon: "archive-box-20-solid",
        disabled: true,
        click: () => {
          notification.warning(
            "Installation Report",
            "Installation reports are not available for collaborator-only customers. Only internet customers can have installation reports."
          );
        },
      },
    ]);
  }

  // Add "View Installation Reports" if customer has reports and is internet customer
  if (row.hasInstallationReport && row.is_internet === "yes") {
    // Get installation reports for this customer and sort by date (most recent first)
    const customerReports = installationReports.value
      .filter((report: any) => report.customer_id === row.id)
      .sort((a: any, b: any) => {
        const dateA = new Date(
          a.installation_completed_at ||
            a.on_air_date ||
            a.installation_created_at ||
            0
        );
        const dateB = new Date(
          b.installation_completed_at ||
            b.on_air_date ||
            b.installation_created_at ||
            0
        );
        return dateB.getTime() - dateA.getTime(); // Most recent first
      });

    // Create individual menu items for each installation report
    // Number them in reverse order so newest report has highest number
    const installationMenuItems = customerReports.map(
      (report: any, index: number) => {
        console.log("🔍 [DEBUG] Creating menu item for report:", {
          index,
          reportId: report.installation_id,
          status: report.installation_status,
          date: report.installation_completed_at || report.on_air_date,
          fullReport: report,
        });

        return {
          label: `Installation #${customerReports.length - index} (${
            report.installation_status || "Unknown"
          }) - ${formatDate(
            report.installation_completed_at || report.on_air_date
          )}`,
          icon: "file-text-20-solid",
          click: () => {
            console.log(
              "🔍 [DEBUG] Menu item clicked for report:",
              report.installation_id
            );
            viewInstallationReportDetail(report.installation_id);
          },
        };
      }
    );

    // Add each report as a separate menu item
    installationMenuItems.forEach((item, index) => {
      baseItems.push([item]);
    });
  }

  baseItems.push(
    [
      {
        label: "View Maps",
        icon: "arrow-right-circle-20-solid",
        click: () => window.open(row.gmaps_link, "_blank"),
      },
    ],
    [
      {
        label: "Delete",
        icon: "trash-2-20-solid",
        click: () => openDeleteConfirmation(row),
      },
    ]
  );

  return baseItems;
};

const notification = useNotification();
const modal = useModal();

function OpenModalAddCustomer(isEdit: boolean, data: any) {
  modal.open(FormAddComponent, {
    isEdit,
    data,
    async onSuccess() {
      await getData();
      modal.close();
    },
  });
}

function OpenModalReportInstallation(isEdit: boolean, data: any) {
  console.log("[CustomerIndex] OpenModalReportInstallation called:", {
    isEdit,
    data,
  });

  modalData.value = { isEdit, data };
  showInstallationModal.value = true;

  console.log("[CustomerIndex] Modal state set:", {
    showInstallationModal: showInstallationModal.value,
    modalData: modalData.value,
  });
}

function closeInstallationModal() {
  showInstallationModal.value = false;
  modalData.value = { isEdit: false, data: null };
}

async function onInstallationSuccess() {
  console.log("[CustomerIndex] Installation report success callback");
  await getData();
  if (notification && notification.success) {
    notification.success(
      "Success!",
      "Installation report created successfully"
    );
  }
  closeInstallationModal();
}

function OpenCustomerDetailModal(customerId: string) {
  selectedCustomerId.value = customerId;
  showDetailModal.value = true;
}

function closeDetailModal() {
  showDetailModal.value = false;
  selectedCustomerId.value = null;
}

function navigateToInstallationReports(customerId: string) {
  // Navigate to installation reports page with customer filter
  navigateTo(
    `/dashboard/report/customer-installation/reports?customer_id=${customerId}`
  );
}

function viewInstallationReportDetail(installationId: string) {
  console.log(
    "🔍 [DEBUG] viewInstallationReportDetail called with installationId:",
    installationId
  );

  // Check if installationId is valid
  if (!installationId) {
    console.error("❌ [ERROR] installationId is empty or undefined");
    notification.error(
      "Error",
      "Installation ID is missing. Cannot open installation report."
    );
    return;
  }

  // Set navigation context to indicate we came from customer page
  const { setNavigationContext } = useNavigationContext();
  setNavigationContext({
    from: "customer",
    returnUrl: "/dashboard/customer",
    returnLabel: "Back to Customer",
  });

  console.log(
    "🔍 [DEBUG] Navigating to installation report detail page:",
    `/dashboard/report/customer-installation/detail/${installationId}`
  );

  try {
    // Navigate to the specific installation report detail page
    navigateTo(
      `/dashboard/report/customer-installation/detail/${installationId}`
    );
  } catch (error) {
    console.error("❌ [ERROR] Navigation failed:", error);
    notification.error(
      "Navigation Error",
      "Failed to navigate to installation report detail page."
    );
  }
}

function formatDate(dateString: string | undefined) {
  if (!dateString) return "N/A";
  return new Date(dateString).toLocaleDateString("id-ID", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function debugInstallationReports() {
  console.log("🔍 [DEBUG] === INSTALLATION REPORTS DEBUG ===");
  console.log("Total installation reports:", installationReports.value.length);
  console.log("All installation reports:", installationReports.value);

  console.log("🔍 [DEBUG] === CUSTOMERS WITH REPORTS ===");
  customer.value.forEach((customerItem: any) => {
    if (customerItem.hasInstallationReport) {
      const customerReports = installationReports.value.filter(
        (report: any) => report.customer_id === customerItem.id
      );
      console.log(`Customer: ${customerItem.name} (${customerItem.id})`, {
        reportCount: customerReports.length,
        reports: customerReports.map((report) => ({
          id: report.installation_id,
          status: report.installation_status,
          date: report.installation_completed_at || report.on_air_date,
          customer_id: report.customer_id,
        })),
      });
    }
  });

  // Test navigation with first available report
  const firstReport = installationReports.value[0];
  if (firstReport) {
    console.log(
      "🔍 [DEBUG] Testing navigation with first report:",
      firstReport.installation_id
    );
    viewInstallationReportDetail(firstReport.installation_id);
  } else {
    console.log("❌ [ERROR] No installation reports found to test with");
  }
}

// Function to get count of customers by status
function getStatusCount(status: string) {
  return customer.value.filter((customer: any) => {
    return getCustomerDeviceStatus(customer) === status;
  }).length;
}

// Computed property for related customers (for broadcast feature)
// Only shows customers with unpaid or pending invoices for payment reminders
const relatedCustomers = computed(() => {
  return customer.value
    .filter((c: Customer) => {
      // Only include customers with unpaid or pending invoices
      return c.hasUnpaidInvoice === true || c.hasPendingInvoice === true;
    })
    .map((c: Customer) => ({
      name: c.name,
      phone: c.phone,
      is_internet: c.is_internet,
      is_collaborator: c.is_collaborator,
    }));
});
</script>

<template>
  <div class="space-y-6">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center justify-center py-12">
      <div class="text-center">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
        <p class="text-gray-600">Memuat data pelanggan...</p>
      </div>
    </div>

    <!-- Content (hidden while loading) -->
    <div v-else class="space-y-6">
    <AdminPageHeader
      title="Pelanggan"
      description="Kelola data pelanggan, layanan, dan status koneksi."
      icon="users"
      eyebrow="Manajemen Pelanggan"
    >
      <template #actions>
      <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
        <BroadcastFeature
          :related-customers="relatedCustomers"
          class="w-full sm:w-auto"
          :title="`Kirim pengingat pembayaran kepada ${relatedCustomers.length} pelanggan dengan tagihan belum dibayar atau menunggu`"
        >
          <template #leading>
            <LucideIcon name="send" :size="16" />
          </template>
        </BroadcastFeature>
        <UButton
          label="Tambah Pelanggan"
          @click="OpenModalAddCustomer(false, null)"
          class="w-full sm:w-auto"
        >
          <template #leading>
            <LucideIcon name="plus" :size="16" />
          </template>
        </UButton>
        <UButton
          label="Tambah Laporan Instalasi"
          @click="OpenModalReportInstallation(false, null)"
          class="w-full sm:w-auto"
          color="primary"
        >
          <template #leading>
            <LucideIcon name="plus" :size="16" />
          </template>
        </UButton>
        <UButton
          label="Muat Ulang Status Perangkat"
          @click="refreshDeviceStatuses"
          class="w-full sm:w-auto"
          color="blue"
          variant="outline"
        >
          <template #leading>
            <LucideIcon name="rotate-cw" :size="16" />
          </template>
        </UButton>
      </div>
      </template>
    </AdminPageHeader>

    <!-- Search -->
    <div>
      <div class="flex-1 search-input-wrapper">
        <UInput
          v-model="q"
          placeholder="Cari nama, email, atau nomor telepon pelanggan..."
          class="w-full customer-search"
        >
          <template #leading>
            <LucideIcon name="search" :size="16" class="text-[#A93133]" />
          </template>
        </UInput>
      </div>
    </div>

    <!-- Compact status filters -->
    <div class="customer-filter-panel rounded-2xl border bg-white p-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_auto] xl:items-end">
        <label class="flex flex-col gap-1 text-xs font-semibold text-gray-600">
          <span>Status perangkat</span>
          <select
            v-model="statusFilter"
            class="customer-filter-select"
            @change="invoiceFilter = 'all'"
          >
            <option value="all">Semua status ({{ customer.length }})</option>
            <option value="down">Terputus ({{ getStatusCount('down') }})</option>
            <option value="mixed">Bervariasi ({{ getStatusCount('mixed') }})</option>
            <option value="up">Terhubung ({{ getStatusCount('up') }})</option>
            <option value="unknown">Tidak diketahui ({{ getStatusCount('unknown') }})</option>
            <option value="off">Tanpa perangkat ({{ getStatusCount('off') }})</option>
          </select>
        </label>
        <label class="flex flex-col gap-1 text-xs font-semibold text-gray-600">
          <span>Area pelanggan</span>
          <select v-model="areaFilter" class="customer-filter-select">
            <option value="all">Semua area ({{ customer.length }})</option>
            <option
              v-for="area in customerAreaOptions"
              :key="area.value"
              :value="area.value"
            >
              {{ area.label }}
            </option>
            <option v-if="customersWithoutAreaCount" value="unknown">
              Area belum ditentukan ({{ customersWithoutAreaCount }})
            </option>
          </select>
        </label>
        <label class="flex flex-col gap-1 text-xs font-semibold text-gray-600">
          <span>Status tagihan</span>
          <select
            v-model="invoiceFilter"
            class="customer-filter-select"
            @change="statusFilter = 'all'"
          >
            <option value="all">Semua tagihan</option>
            <option value="unpaid_pending">
              Belum dibayar / menunggu ({{
                customer.filter((item: any) => item.hasUnpaidInvoice || item.hasPendingInvoice).length
              }})
            </option>
          </select>
        </label>
        <UButton
          v-if="statusFilter !== 'all' || invoiceFilter !== 'all' || areaFilter !== 'all'"
          label="Hapus Filter"
          class="w-full xl:min-w-36"
          color="gray"
          variant="outline"
          @click="
            statusFilter = 'all';
            invoiceFilter = 'all';
            areaFilter = 'all';
          "
        >
          <template #leading>
            <LucideIcon name="x" :size="16" />
          </template>
        </UButton>
      </div>
      <p class="mt-3 text-xs text-gray-500">
        Menampilkan {{ filteredCustomers.length }} pelanggan
      </p>
    </div>

    <!-- Mobile Card View -->
    <div class="block sm:hidden space-y-4">
      <div
        v-for="customer in rows"
        :key="customer.id"
        :class="[
          'bg-white rounded-lg border p-4 shadow-sm hover:shadow-md transition-shadow',
          customer.hasUnpaidInvoice || customer.hasPendingInvoice
            ? 'border-yellow-400 border-2 bg-yellow-50'
            : 'border-gray-200',
        ]"
      >
        <!-- Customer Header -->
        <div class="flex items-start justify-between mb-3">
          <div class="flex-1">
            <button
              @click="OpenCustomerDetailModal(customer.id)"
              :class="[
                'text-lg font-semibold hover:underline',
                getCustomerDeviceStatus(customer) === 'down'
                  ? 'text-red-600 hover:text-red-800'
                  : getCustomerDeviceStatus(customer) === 'mixed'
                  ? 'text-orange-600 hover:text-orange-800'
                  : 'text-blue-600 hover:text-blue-800',
              ]"
            >
              {{ customer.name }}
            </button>
            <div class="flex items-center gap-3 mt-2 flex-wrap">
              <span
                v-if="customer.hasInstallationReport"
                class="inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-medium bg-green-100 text-green-800 whitespace-nowrap"
              >
                <LucideIcon name="file-text" :size="12" class="mr-1.5" />
                {{
                  customer.installationReportCount > 1
                    ? `${customer.installationReportCount} Reports`
                    : "Report"
                }}
              </span>
              <!-- Invoice Status Badge -->
              <span
                v-if="customer.hasUnpaidInvoice"
                class="inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-medium bg-red-100 text-red-800 whitespace-nowrap"
                :title="`${customer.unpaidInvoiceCount || 0} tagihan belum dibayar`"
              >
                <LucideIcon name="alert-circle" class="w-3 h-3 mr-1.5" />
                {{ customer.unpaidInvoiceCount || 0 }} Unpaid
              </span>
              <span
                v-if="customer.hasPendingInvoice"
                class="inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 whitespace-nowrap"
                :title="`${
                  customer.pendingInvoiceCount || 0
                } pending invoice(s)`"
              >
                <LucideIcon name="clock" class="w-3 h-3 mr-1.5" />
                {{ customer.pendingInvoiceCount || 0 }} Pending
              </span>
              <!-- Device Status Indicator -->
              <span v-if="customer.hasInstallationReport" 
                    :class="[
                      'inline-flex items-center px-2.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap',
                      getCustomerDeviceStatus(customer) === 'down' 
                        ? 'bg-red-100 text-red-800' 
                        : getCustomerDeviceStatus(customer) === 'mixed'
                        ? 'bg-orange-100 text-orange-800'
                        : getCustomerDeviceStatus(customer) === 'up'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    ]"
                    :title="`Device Status: ${getCustomerDeviceStatus(customer).toUpperCase()}`">
                <LucideIcon 
                  :name="getCustomerDeviceStatus(customer) === 'down' ? 'x-circle' : getCustomerDeviceStatus(customer) === 'mixed' ? 'alert-triangle' : getCustomerDeviceStatus(customer) === 'up' ? 'check-circle' : 'question-mark-circle'" 
                  :size="12" 
                  class="mr-1.5" 
                />
                {{ getCustomerDeviceStatus(customer).toUpperCase() }}
              </span>
            </div>
          </div>
          <UDropdown :items="items(customer)">
            <UButton 
              color="gray" 
              variant="ghost" 
              class="mobile-actions-btn flex-shrink-0 min-w-[44px] h-11 px-2 border border-gray-300 rounded-lg hover:bg-gray-100 shadow-sm"
            >
              <LucideIcon name="ellipsis-vertical" :size="20" class="text-gray-700" />
            </UButton>
          </UDropdown>
        </div>

        <!-- Customer Details -->
        <div class="space-y-2 text-sm">
          <div class="flex items-center gap-2">
            <LucideIcon name="phone" class="w-4 h-4 text-gray-400" />
            <span class="text-gray-600">{{ customer.phone }}</span>
          </div>
          <div class="flex items-center gap-2">
            <LucideIcon name="map-pin" class="w-4 h-4 text-gray-400" />
            <span class="text-gray-600">{{ customer.address }}</span>
          </div>
          <div v-if="customer.area" class="flex items-center gap-2">
            <LucideIcon name="building" class="w-4 h-4 text-gray-400" />
            <span class="text-gray-600">{{ customer.area.name_city }}</span>
            <span
              v-if="customer.area.code_name"
              class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800"
            >
              {{ customer.area.code_name }}
            </span>
          </div>

          <!-- Customer Type Indicators -->
          <div class="flex items-center gap-2 flex-wrap">
            <LucideIcon name="tag" :size="16" class="text-gray-400" />
            <div class="flex gap-1 flex-wrap">
              <span v-if="customer.is_internet === 'yes'" 
                    class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                <LucideIcon name="wifi" :size="12" class="mr-1" />
                Internet
              </span>
              <span v-if="customer.is_collaborator === 'yes'" 
                    class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                <LucideIcon name="handshake" :size="12" class="mr-1" />
                Collaborator
              </span>
              <span
                v-if="customer.is_terminal"
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-cyan-100 text-cyan-800"
              >
                <LucideIcon name="server" class="w-3 h-3 mr-1" />
                Terminal
              </span>
              <span
                v-if="
                  customer.is_internet !== 'yes' &&
                  customer.is_collaborator !== 'yes' &&
                  !customer.is_terminal
                "
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
              >
                <LucideIcon name="user" :size="12" class="mr-1" />
                Regular
              </span>
            </div>
          </div>
          <!-- NEW: Packet Internet Information -->
          <div class="flex items-start gap-2">
            <LucideIcon name="wifi" :size="16" class="text-gray-400 mt-0.5" />
            <div class="flex-1">
              <div
                v-if="customer.products && customer.products.length > 0"
                class="space-y-1"
              >
                <div
                  v-for="(product, index) in customer.products"
                  :key="product.id"
                  class="flex items-center gap-2"
                >
                  <span
                    class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                  >
                    {{ product.name }}
                  </span>
                  <span
                    v-if="product.downloadSpeed && product.uploadSpeed"
                    class="text-xs text-gray-500"
                  >
                    {{ product.downloadSpeed }}M/{{ product.uploadSpeed }}M
                  </span>
                </div>
                <div
                  v-if="customer.product_count > 1"
                  class="text-xs text-gray-500"
                >
                  {{ customer.product_count }} different packages
                </div>
              </div>
              <div v-else class="text-gray-500 italic">Belum ada paket yang ditetapkan</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Desktop Table View -->
    <div class="hidden sm:block">
      <div class="overflow-hidden rounded border bg-white">
        <UTable :rows="rows" :columns="columns" class="w-full customer-table">
          <template #number-data="{ row }">
            <div class="table-cell-content">
              <span class="customer-row-number">{{ row.number }}</span>
            </div>
          </template>

          <template #name-data="{ row }">
            <div class="flex items-center space-x-3 flex-wrap">
              <button
                @click="OpenCustomerDetailModal(row.id)"
                :class="[
                  'font-semibold text-[#A93133] transition-colors hover:text-[#852529] hover:underline',
                  getCustomerDeviceStatus(row) === 'down'
                    ? 'text-[#A93133]'
                    : getCustomerDeviceStatus(row) === 'mixed'
                    ? 'text-orange-700'
                    : 'text-[#A93133]',
                ]"
              >
                {{ row.name }}
              </button>
            </div>
          </template>

          <template #phone-data="{ row }">
            <div class="table-cell-content">
              <span class="text-sm text-gray-700 whitespace-nowrap">{{ row.phone }}</span>
            </div>
          </template>

          <template #status-data="{ row }">
            <div class="table-cell-content">
              <div class="flex flex-col gap-1 items-start">
                <!-- Status Badge -->
                <span v-if="!row.hasInstallationReport" 
                      class="inline-flex items-center px-2 py-0.5 rounded-full border border-emerald-100 bg-emerald-50 text-xs font-medium text-emerald-700 whitespace-nowrap">
                  <LucideIcon name="check-circle" :size="12" class="mr-1" />
                  Aktif
                </span>
                <span v-else-if="getCustomerDeviceStatus(row) === 'down'" 
                      class="inline-flex items-center px-2 py-0.5 rounded-full border border-rose-100 bg-rose-50 text-xs font-medium text-rose-700 whitespace-nowrap">
                  <LucideIcon name="x-circle" :size="12" class="mr-1" />
                  Terputus
                  <span v-if="row.installationReportCount > 0" class="ml-1 font-semibold text-rose-700">
                    ({{ row.installationReportCount }} laporan)
                  </span>
                </span>
                <span v-else-if="getCustomerDeviceStatus(row) === 'mixed'" 
                      class="inline-flex items-center px-2 py-0.5 rounded-full border border-amber-100 bg-amber-50 text-xs font-medium text-amber-700 whitespace-nowrap">
                  <LucideIcon name="alert-triangle" :size="12" class="mr-1" />
                  Campuran
                  <span v-if="row.installationReportCount > 0" class="ml-1 font-semibold text-amber-700">
                    ({{ row.installationReportCount }} laporan)
                  </span>
                </span>
                <span v-else-if="getCustomerDeviceStatus(row) === 'up'" 
                      class="inline-flex items-center px-2 py-0.5 rounded-full border border-emerald-100 bg-emerald-50 text-xs font-medium text-emerald-700 whitespace-nowrap">
                  <LucideIcon name="check-circle" :size="12" class="mr-1" />
                  Terhubung
                  <span v-if="row.installationReportCount > 0" class="ml-1 font-semibold text-emerald-700">
                    ({{ row.installationReportCount }} laporan)
                  </span>
                </span>
                <span v-else 
                      class="inline-flex items-center px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-xs font-medium text-slate-600 whitespace-nowrap">
                  <LucideIcon name="question-mark-circle" :size="12" class="mr-1" />
                  Tidak diketahui
                </span>
              </div>
            </div>
          </template>

          <template #address-data="{ row }">
            <div class="table-cell-content-address">
              <div 
                class="text-sm text-gray-700 cursor-help address-text" 
                :title="row.address"
                style="text-overflow: ellipsis; white-space: nowrap; overflow: hidden;"
              >
                {{ row.address }}
              </div>
            </div>
          </template>

          <template #area_name-data="{ row }">
            <div class="table-cell-content">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-sm text-gray-700 whitespace-nowrap">{{ row.area?.name_city || 'Tidak tersedia' }}</span>
                <span v-if="row.area?.code_name" 
                      class="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-semibold bg-[#f9ebeb] text-[#A93133] whitespace-nowrap">
                  {{ row.area.code_name }}
                </span>
              </div>
            </div>
          </template>

          <template #product_name-data="{ row }">
            <div class="table-cell-content-product">
              <div v-if="row.products && row.products.length > 0" class="product-list">
                <div class="flex flex-col gap-1">
                  <template v-for="(product, index) in row.products" :key="product.id">
                    <div class="flex items-center gap-1.5">
                      <span class="inline-flex items-center rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
                        {{ product.name }}
                      </span>
                      <span v-if="product.downloadSpeed && product.uploadSpeed" 
                            class="text-xs text-gray-500 whitespace-nowrap">
                        {{ product.downloadSpeed }}M/{{ product.uploadSpeed }}M
                      </span>
                    </div>
                  </template>
                </div>
              </div>
              <div v-else class="text-sm text-gray-500 italic">
                Belum ada paket
              </div>
            </div>
          </template>

          <template #customer_type-data="{ row }">
            <div class="table-cell-content">
              <div class="flex flex-wrap gap-1 items-center">
                <span v-if="row.is_internet === 'yes'" 
                      class="inline-flex items-center rounded-full border border-[#eadbdd] bg-[#f8eeee] px-2 py-0.5 text-xs font-medium text-[#7f3033] whitespace-nowrap">
                  <LucideIcon name="wifi" :size="12" class="mr-1" />
                  Internet
                </span>
                <span v-if="row.is_collaborator === 'yes'" 
                      class="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                  <LucideIcon name="handshake" :size="12" class="mr-1" />
                  Mitra
                </span>
                <span v-if="row.is_internet !== 'yes' && row.is_collaborator !== 'yes'" 
                      class="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap">
                  <LucideIcon name="user" :size="12" class="mr-1" />
                  Regular
                </span>
              </div>
            </div>
          </template>

          <template #actions-data="{ row }">
            <div class="table-cell-content">
              <div class="flex justify-center">
                <UDropdown :items="items(row)">
                  <UButton color="red" variant="ghost" size="sm" class="customer-table-action">
                    <LucideIcon name="ellipsis-vertical" :size="16" />
                  </UButton>
                </UDropdown>
              </div>
            </div>
          </template>
        </UTable>
      </div>
    </div>

    <!-- Customer Detail Modal -->
    <CustomerDetailModal
      v-if="showDetailModal && selectedCustomerId"
      :customer-id="selectedCustomerId"
      @close="closeDetailModal"
    />

    <!-- Delete Confirmation Modal -->
    <CustomerDeleteConfirmationModal
      v-if="showDeleteModal"
      :is-open="showDeleteModal"
      :customer-id="deleteCustomerId"
      :customer-name="deleteCustomerName"
      :customer-phone="deleteCustomerPhone"
      @close="closeDeleteModal"
      @deleted="onCustomerDeleted"
    />

    <!-- Installation Report Modal -->
    <UModal 
      v-model="showInstallationModal" 
      :prevent-close="false" 
      :ui="{ 
        width: 'w-[95vw]', 
        height: 'h-auto max-h-[95vh]',
        background: 'bg-white'
      }"
      class="installation-report-modal"
    >
      <UCard 
        class="w-full max-w-none md:max-w-none lg:max-w-none max-h-[95vh] flex flex-col bg-white installation-card overflow-hidden" 
        :ui="{ 
          background: 'bg-white', 
          body: { padding: 'p-0', background: 'bg-white', base: 'flex-1 flex flex-col min-h-0 overflow-hidden' }, 
          header: { background: 'bg-white', padding: 'p-6', base: 'bg-white flex-shrink-0' },
          base: 'bg-white flex flex-col overflow-hidden'
        }"
      >
        <template #header>
          <div class="flex justify-between items-center bg-white rounded-xl border-b border-gray-200 pb-4">
            <h3 class="text-xl font-bold text-black">Laporan Instalasi</h3>
            <UButton 
              @click="closeInstallationModal" 
              variant="outline" 
              size="md"
              class="close-button-installation"
            >
              <LucideIcon name="x" :size="20" />
            </UButton>
          </div>
        </template>

        <FormCustomerInstallation
          :is-edit="modalData.isEdit"
          :data="modalData.data"
          @success="onInstallationSuccess"
          @close="closeInstallationModal"
        />
      </UCard>
    </UModal>
    </div>
    <!-- End of v-else content -->
  </div>
</template>

<style scoped>
/* CRITICAL: Override HeadlessUI dialog panel max-width for Installation Report Modal */
/* ONLY target HeadlessUI dialog panels that are ancestors of installation report modal */
/* Mobile: Keep default size */
@media (max-width: 639px) {
  .installation-report-modal :deep([id^="headlessui-dialog-panel"]),
  :deep(.installation-report-modal ~ [id^="headlessui-dialog-panel"]) {
    max-width: 95vw !important;
    width: 95vw !important;
  }
}

/* Desktop: Make it larger like FormAddCustomer */
@media (min-width: 640px) {
  .installation-report-modal :deep([id^="headlessui-dialog-panel"]),
  :deep(.installation-report-modal ~ [id^="headlessui-dialog-panel"]) {
    max-width: none !important;
    width: 95vw !important;
  }
  
  /* Specifically override the sm:max-w-lg Tailwind class that sets max-width: 32rem */
  .installation-report-modal :deep([id^="headlessui-dialog-panel"].sm\:max-w-lg),
  .installation-report-modal :deep([id^="headlessui-dialog-panel"][class*="max-w-lg"]),
  :deep(.installation-report-modal ~ [id^="headlessui-dialog-panel"].sm\:max-w-lg),
  :deep(.installation-report-modal ~ [id^="headlessui-dialog-panel"][class*="max-w-lg"]) {
    max-width: none !important;
    width: 95vw !important;
  }
  
  /* Alternative: Target any dialog panel that contains our installation report modal content */
  :deep([id^="headlessui-dialog-panel"]:has(.installation-card)) {
    max-width: none !important;
    width: 95vw !important;
  }
  
  :deep([id^="headlessui-dialog-panel"]:has(.installation-card).sm\:max-w-lg),
  :deep([id^="headlessui-dialog-panel"]:has(.installation-card)[class*="max-w-lg"]) {
    max-width: none !important;
    width: 95vw !important;
  }
}

/* Installation Report Modal - White background */
.installation-report-modal :deep([class*="UModal"]),
.installation-report-modal :deep([id^="headlessui-dialog-panel"]) {
  background-color: #FFFFFF !important;
}

:deep(.installation-report-modal [class*="UModal"]),
:deep(.installation-report-modal [id^="headlessui-dialog-panel"]) {
  background-color: #FFFFFF !important;
}

/* Modal overlay - ensure it doesn't interfere */
:deep([id^="headlessui-dialog-overlay"]) {
  background-color: rgba(0, 0, 0, 0.5) !important;
}

/* Card container */
.installation-card,
:deep(.installation-card),
:deep(.installation-report-modal [class*="UCard"]),
:deep(.installation-report-modal [class*="ui-card"]) {
  background-color: #FFFFFF !important;
  background: #FFFFFF !important;
}

/* Desktop: Make card full width */
@media (min-width: 640px) {
  .installation-card,
  :deep(.installation-card),
  :deep(.installation-report-modal [class*="UCard"]),
  :deep(.installation-report-modal [class*="ui-card"]) {
    width: 100% !important;
    max-width: none !important;
  }
}

/* Card header - white background */
:deep(.installation-card [class*="header"]),
:deep(.installation-report-modal [class*="UCard"] [class*="header"]),
:deep(.installation-report-modal [class*="ui-card"] [class*="header"]),
:deep(.installation-card > div:first-child),
:deep(.installation-report-modal [class*="UCard"] > div:first-child),
:deep(.installation-report-modal [class*="ui-card"] > div:first-child) {
  background-color: #FFFFFF !important;
  background: #FFFFFF !important;
  color: #000000 !important;
}

/* Card body */
:deep(.installation-card [class*="body"]),
:deep(.installation-report-modal [class*="UCard"] [class*="body"]),
:deep(.installation-report-modal [class*="ui-card"] [class*="body"]) {
  background-color: #FFFFFF !important;
  background: #FFFFFF !important;
  display: flex !important;
  flex-direction: column !important;
  min-height: 0 !important;
  flex: 1 !important;
  overflow: hidden !important;
}

/* Ensure modal panel allows scrolling and doesn't overflow */
:deep([id^="headlessui-dialog-panel"]) {
  max-height: 95vh !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
}

:deep([id^="headlessui-dialog-panel"] .installation-card) {
  max-height: 95vh !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
  height: 100% !important;
}

/* Ensure card body contains all content */
:deep(.installation-card [class*="body"]) {
  overflow: hidden !important;
  max-height: 100% !important;
}

/* All text in modal header */
:deep(.installation-card [class*="header"] *),
:deep(.installation-report-modal [class*="UCard"] [class*="header"] *),
:deep(.installation-report-modal [class*="ui-card"] [class*="header"] *) {
  color: #000000 !important;
}

/* Override any dark mode styles in modal */
:deep(.installation-card [class*="dark:bg-gray-800"]),
:deep(.installation-card [class*="dark:text-gray-200"]),
:deep(.installation-report-modal [class*="UCard"] [class*="dark:bg-gray-800"]),
:deep(.installation-report-modal [class*="UCard"] [class*="dark:text-gray-200"]),
:deep(.installation-report-modal [class*="ui-card"] [class*="dark:bg-gray-800"]),
:deep(.installation-report-modal [class*="ui-card"] [class*="dark:text-gray-200"]) {
  background-color: #FFFFFF !important;
  background: #FFFFFF !important;
  color: #000000 !important;
}

/* Force remove any dark backgrounds from header */
:deep(.installation-card [class*="header"]),
:deep(.installation-report-modal [class*="UCard"] [class*="header"]) {
  background-color: #FFFFFF !important;
  background: #FFFFFF !important;
  background-image: none !important;
}

/* Override any gradient or dark backgrounds in header */
:deep(.installation-card [class*="header"][style*="background"]),
:deep(.installation-report-modal [class*="UCard"] [class*="header"][style*="background"]) {
  background: #FFFFFF !important;
  background-color: #FFFFFF !important;
  background-image: none !important;
}

/* Ensure modal panel has white background */
:deep([id^="headlessui-dialog-panel"] [class*="UCard"]),
:deep([id^="headlessui-dialog-panel"] [class*="ui-card"]) {
  background-color: #FFFFFF !important;
  background: #FFFFFF !important;
}

/* Override any gradient backgrounds */
:deep([class*="UCard"] [class*="bg-gradient"]),
:deep([class*="ui-card"] [class*="bg-gradient"]) {
  background: #FFFFFF !important;
  background-color: #FFFFFF !important;
}

/* Close button styling for Installation Report modal */
.close-button-installation {
  border: 2px solid #D1D5DB !important;
  background-color: #FFFFFF !important;
  color: #374151 !important;
  min-width: 40px !important;
  min-height: 40px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 8px !important;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
  transition: all 0.2s ease-in-out !important;
}

.close-button-installation:hover {
  background-color: #FEF2F2 !important;
  border-color: #F87171 !important;
  color: #DC2626 !important;
  box-shadow: 0 2px 4px 0 rgba(0, 0, 0, 0.1) !important;
  transform: scale(1.05) !important;
}

.close-button-installation:active {
  transform: scale(0.95) !important;
}

.close-button-installation:focus {
  outline: 2px solid #2563EB !important;
  outline-offset: 2px !important;
}

/* Search input text color - ensure white text is visible */
.search-input-wrapper :deep(input) {
  color: #292524 !important;
  background-color: #ffffff !important;
  border: 1px solid #e6dfe0 !important;
  border-radius: 0.75rem !important;
  box-shadow: 0 1px 2px rgba(41, 37, 36, 0.04);
}

.search-input-wrapper :deep(input:focus) {
  border-color: #a93133 !important;
  box-shadow: 0 0 0 3px rgba(169, 49, 51, 0.12) !important;
}

.search-input-wrapper :deep(input::placeholder) {
  color: #8b8182 !important;
  opacity: 1;
}

/* Keep the search affordance visible on the light input surface. */
.search-input-wrapper :deep([class*="leading"] svg),
.search-input-wrapper :deep([class*="leading"] path),
.search-input-wrapper :deep(svg) {
  color: #a93133 !important;
  stroke: #a93133 !important;
}

.customer-filter-panel {
  border-color: #e7e1e2;
  box-shadow: 0 2px 8px rgba(41, 37, 36, 0.035);
}

.customer-filter-select {
  appearance: auto;
  width: 100%;
  min-height: 2.75rem;
  border: 1px solid #e7e1e2 !important;
  background: #ffffff !important;
  color: #292524 !important;
  opacity: 1 !important;
  color-scheme: light;
  border-radius: 0.75rem !important;
  padding: 0.625rem 2.25rem 0.625rem 0.75rem;
  font-size: 0.875rem;
  box-shadow: 0 1px 2px rgba(41, 37, 36, 0.04);
}

.customer-filter-select option {
  background: #ffffff;
  color: #292524;
}

.customer-filter-select:focus {
  border-color: #a93133 !important;
  background: #ffffff !important;
  outline: none;
  box-shadow: 0 0 0 3px rgba(169, 49, 51, 0.12) !important;
}

/* Customer table: softer separators, brand accents, and predictable columns. */
.customer-table :deep(table) {
  border-collapse: collapse;
  border-spacing: 0;
  width: 100%;
  min-width: 0;
  table-layout: fixed;
}

.customer-table :deep(th) {
  box-sizing: border-box;
  min-width: 0;
  padding: 0.75rem 0.5rem !important;
  font-weight: 600 !important;
  font-size: 0.75rem !important;
  line-height: 1.25rem !important;
  color: #64748b !important;
  background-color: #f8fafc !important;
  border-bottom: 1px solid #e2e8f0 !important;
  white-space: normal;
  vertical-align: middle !important;
  text-align: left;
  text-transform: uppercase;
  border-left: 0 !important;
  border-right: 0 !important;
}

/* Fixed proportions keep all columns aligned without an oversized table. */
.customer-table :deep(th:first-child),
.customer-table :deep(td:first-child) {
  width: 5%;
}

.customer-table :deep(th:nth-child(2)),
.customer-table :deep(td:nth-child(2)) {
  width: 12%;
}

.customer-table :deep(th:nth-child(3)),
.customer-table :deep(td:nth-child(3)) {
  width: 12%;
}

.customer-table :deep(th:nth-child(4)),
.customer-table :deep(td:nth-child(4)) {
  width: 19%;
}

.customer-table :deep(th:nth-child(5)),
.customer-table :deep(td:nth-child(5)) {
  width: 16%;
}

.customer-table :deep(th:nth-child(6)),
.customer-table :deep(td:nth-child(6)) {
  width: 9%;
}

.customer-table :deep(th:nth-child(7)),
.customer-table :deep(td:nth-child(7)) {
  width: 12%;
}

.customer-table :deep(th:nth-child(8)),
.customer-table :deep(td:nth-child(8)) {
  width: 9%;
}

.customer-table :deep(th:last-child),
.customer-table :deep(td:last-child) {
  width: 6%;
  text-align: center;
}

.customer-table :deep(td) {
  box-sizing: border-box;
  min-width: 0;
  padding: 0.75rem 0.5rem !important;
  overflow-wrap: anywhere;
  vertical-align: middle !important;
  border-bottom: 1px solid #e2e8f0 !important;
  border-left: 0 !important;
  border-right: 0 !important;
  color: #475569 !important;
  font-size: 0.875rem !important;
  line-height: 1.25rem;
}

.customer-row-number {
  display: inline-flex;
  min-width: 1.5rem;
  align-items: center;
  justify-content: center;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  background-color: #f8fafc;
  padding: 0.15rem 0.25rem;
  color: #475569;
  font-size: 0.75rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.customer-table :deep(tbody tr) {
  background-color: #ffffff;
  transition: background-color 0.15s ease-in-out;
}

.customer-table :deep(tbody tr:hover) {
  background-color: #f8fafc !important;
}

.customer-table :deep(tbody tr:nth-child(even)) {
  background-color: #ffffff !important;
}

/* Table cell content wrapper for consistent alignment */
.table-cell-content {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  min-height: 36px;
  vertical-align: middle;
}

/* Special alignment for product column */
.table-cell-content-product {
  display: flex;
  align-items: center;
  min-height: 36px;
  vertical-align: middle;
  overflow-wrap: anywhere;
}

/* Special alignment for address column */
.table-cell-content-address {
  display: flex;
  align-items: center;
  min-height: 36px;
  vertical-align: middle;
  min-width: 0;
}

/* Address text with ellipsis */
.address-text {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
  max-width: 100%;
  display: block;
}

/* Product list styling */
.product-list {
  max-width: 100%;
}

/* Ensure badges are properly aligned */
.customer-table :deep(.inline-flex) {
  vertical-align: middle;
}

.customer-table :deep(td:nth-child(2) button) {
  max-width: 100%;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
}

.customer-table :deep(td:nth-child(3) span) {
  white-space: normal !important;
  overflow-wrap: anywhere;
}

.customer-table :deep(td:nth-child(4) .inline-flex),
.customer-table :deep(td:nth-child(7) .inline-flex),
.customer-table :deep(td:nth-child(8) .inline-flex) {
  white-space: nowrap !important;
}

.customer-table :deep(.customer-table-action) {
  color: #a93133 !important;
  border-radius: 0.625rem;
}

.customer-table :deep(.customer-table-action:hover) {
  background-color: #f9ebeb !important;
}

/* Mobile Actions Button - Ensure visibility */
@media (max-width: 640px) {
  /* Make Actions button more visible on mobile */
  :deep(.mobile-actions-btn),
  :deep(.mobile-actions-btn button),
  :deep(.mobile-actions-btn [class*="UButton"]) {
    min-width: 44px !important;
    min-height: 44px !important;
    width: 44px !important;
    height: 44px !important;
    border: 1px solid #d1d5db !important;
    background-color: #ffffff !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    border-radius: 0.5rem !important;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05) !important;
    padding: 0 !important;
  }
  
  :deep(.mobile-actions-btn:hover),
  :deep(.mobile-actions-btn button:hover),
  :deep(.mobile-actions-btn [class*="UButton"]:hover) {
    background-color: #f3f4f6 !important;
    border-color: #9ca3af !important;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1) !important;
  }
  
  /* Ensure icon is visible inside Actions button */
  :deep(.mobile-actions-btn svg),
  :deep(.mobile-actions-btn [class*="LucideIcon"]) {
    color: #374151 !important;
    opacity: 1 !important;
    display: block !important;
  }
}
</style>

<style>
/* Global styles for HeadlessUI dialog panel - ONLY affects installation report modal */
/* Target dialog panel with data-installation-report-modal attribute (added via JavaScript) */
/* Desktop: Make it larger like FormAddCustomer */
@media (min-width: 640px) {
  [id^="headlessui-dialog-panel"][data-installation-report-modal="true"] {
    max-width: none !important;
    width: 95vw !important;
  }
  
  /* Override sm:max-w-lg class specifically (removes 32rem constraint) */
  [id^="headlessui-dialog-panel"][data-installation-report-modal="true"].sm\:max-w-lg,
  [id^="headlessui-dialog-panel"][data-installation-report-modal="true"][class*="max-w-lg"] {
    max-width: none !important;
    width: 95vw !important;
  }
}

/* Alternative: Target dialog panel by containing installation-card class */
@media (min-width: 640px) {
  [id^="headlessui-dialog-panel"]:has(.installation-card) {
    max-width: none !important;
    width: 95vw !important;
  }
  
  [id^="headlessui-dialog-panel"]:has(.installation-card).sm\:max-w-lg,
  [id^="headlessui-dialog-panel"]:has(.installation-card)[class*="max-w-lg"] {
    max-width: none !important;
    width: 95vw !important;
  }
}
</style>
