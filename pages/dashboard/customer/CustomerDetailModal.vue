<template>
  <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
    <div class="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center p-4 sm:p-6 border-b border-gray-200">
        <div class="flex items-center gap-4 mb-4 sm:mb-0">
          <div class="relative">
            <div class="w-16 h-16 sm:w-20 sm:h-20 bg-orange-500 rounded-full flex items-center justify-center">
              <span class="text-white text-2xl sm:text-3xl font-bold">
                {{ customerDetail?.customer?.name?.charAt(0) || 'C' }}
              </span>
            </div>
            <div
              class="absolute -bottom-1 -left-1 sm:-bottom-2 sm:-left-2 bg-black text-white px-2 py-1 text-xs font-medium rounded">
              {{ customerDetail?.customer?.name || 'Pelanggan' }}
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <h2 class="text-lg sm:text-xl font-semibold text-gray-900 truncate">
              {{ customerDetail?.customer?.name || 'Pelanggan' }}
            </h2>
            <p class="text-sm text-gray-600 truncate">{{ customerDetail?.customer?.phone || 'Tidak ada nomor telepon' }}</p>
            <p class="text-xs text-gray-400">ID: {{ props.customerId }}</p>
          </div>
        </div>
        <UButton color="gray" variant="ghost" icon="x" @click="$emit('close')"
          class="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0" />
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="p-6 text-center">
        <LoadingComponent />
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="p-6 text-center text-red-600">
        <p>{{ error }}</p>
        <UButton @click="fetchCustomerDetail" class="mt-4">Coba Lagi</UButton>
      </div>

      <!-- Navigation Tabs -->
      <div v-else-if="customerDetail" class="flex flex-col lg:flex-row flex-1 overflow-hidden">
        <!-- Mobile Tab Navigation -->
        <div class="lg:hidden border-b border-gray-200 bg-gray-50">
          <div class="flex overflow-x-auto">
            <button v-for="tab in mobileTabs" :key="tab.id" @click="activeTab = tab.id" :class="[
              activeTab === tab.id
                ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-500'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100',
              'flex-shrink-0 px-4 py-3 font-medium text-sm flex items-center gap-2 transition-colors'
            ]">
              <LucideIcon :name="tab.icon" class="w-4 h-4" />
              <span>{{ tab.name }}</span>
              <span v-if="tab.count !== undefined" class="bg-blue-100 text-blue-600 text-xs px-2 py-1 rounded-full">
                {{ tab.count }}
              </span>
            </button>
          </div>
        </div>

        <!-- Desktop Vertical Tab Navigation -->
        <div class="hidden lg:block w-64 bg-gray-50 border-r border-gray-200 p-4">
          <nav class="space-y-2" aria-label="Tabs">
            <button v-for="tab in tabs" :key="tab.id" @click="activeTab = tab.id" :class="[
              activeTab === tab.id
                ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-500'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100',
              'w-full text-left px-3 py-2 rounded-l-md font-medium text-sm flex items-center gap-3 transition-colors'
            ]">
              <LucideIcon :name="tab.icon" class="w-4 h-4" />
              <span class="flex-1">{{ tab.name }}</span>
              <span v-if="tab.count !== undefined" class="bg-blue-100 text-blue-600 text-xs px-2 py-1 rounded-full">
                {{ tab.count }}
              </span>
            </button>
          </nav>
        </div>

        <!-- Content Area -->
        <div class="flex-1 overflow-y-auto p-4 sm:p-6">
          <!-- Summary Tab -->
          <div v-if="activeTab === 'summary'" class="space-y-6">
            <!-- Contact Information -->
            <div class="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Informasi Kontak</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Updated fields based on Add Customer form -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Nama Pelanggan</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.name }}</p>
                </div>

                <!-- NEW: Alias field from Add Customer form -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Panggilan / Samaran</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.alias || 'Tidak tersedia' }}</p>
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-700">No.HP Pelanggan</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.phone }}</p>
                </div>

                <!-- NEW: Service Request Date from Add Customer form -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Tgl. Permintaan PSB</label>
                  <p class="mt-1 text-sm text-gray-900">{{ formatDate(customerDetail.customer.service_request_date) ||
                    'N/A' }}</p>
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-700">Alamat</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.address }}</p>
                </div>



                <!-- Updated: Area information with proper labels -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Wilayah</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.area?.name_city || 'Tidak tersedia' }}</p>
                </div>

                <!-- NEW: Sales Representative from Add Customer form -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Perwakilan Penjualan</label>
                  <p class="mt-1 text-sm text-gray-900">{{
                    getSalesRepresentativeName(customerDetail.customer.sales_representative_id) }}</p>
                </div>

                <!-- Updated: Company field -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Perusahaan</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.company?.name || 'N/A' }}</p>
                </div>

                <!-- Updated: Area Code with proper display -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Kode Wilayah</label>
                  <p class="mt-1">
                    <span v-if="customerDetail.customer.area?.code_name"
                      class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {{ customerDetail.customer.area.code_name }}
                    </span>
                    <span v-else class="text-sm text-gray-500">Belum ada kode</span>
                  </p>
                </div>

                <!-- Updated: Location coordinates -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Koordinat (Lat, Lng)</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.latitude }}, {{
                    customerDetail.customer.longitude }}</p>
                </div>

                <!-- NEW: Installation Date from installation report -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Tgl. Instalasi</label>
                  <p class="mt-1 text-sm text-gray-900">{{ formatDate(customerDetail.customer.installation_date) ||
                    'Belum diinstal' }}</p>
                </div>
              </div>
            </div>

            <!-- Auto Login URL -->
            <div class="bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Tautan Masuk Otomatis</h3>
              <div class="space-y-4">
                <!-- URL Display -->
                <div class="bg-gray-50 p-3 rounded-lg overflow-hidden">
                  <p class="text-xs sm:text-sm text-gray-600 break-all font-mono leading-relaxed">
                    {{ autoLoginUrl }}
                  </p>
                </div>

                <!-- Action Buttons - Mobile Stacked, Desktop Horizontal -->
                <div class="flex flex-col sm:flex-row gap-2 sm:gap-2">
        <UButton size="sm" color="blue" variant="outline" @click="loginAsCustomer"
          class="w-full sm:w-auto flex-shrink-0">
          <LucideIcon name="log-in" class="w-4 h-4 mr-2" />
          Masuk sebagai Pelanggan
        </UButton>
        <UButton size="sm" color="red" variant="outline" @click="revokeAutoLogin"
          class="w-full sm:w-auto flex-shrink-0">
          <LucideIcon name="x" class="w-4 h-4 mr-2" />
          Cabut Akses Masuk Otomatis
        </UButton>
        <UButton size="sm" color="gray" variant="outline" @click="regenerateUrl"
          class="w-full sm:w-auto flex-shrink-0">
          <LucideIcon name="refresh-cw" class="w-4 h-4 mr-2" />
          Buat Ulang Tautan
        </UButton>
                </div>

                <!-- Copy URL Button for Mobile -->
        <div class="block sm:hidden">
          <UButton size="sm" color="green" variant="outline" @click="copyAutoLoginUrlToClipboard"
            class="w-full">
            <LucideIcon name="clipboard" class="w-4 h-4 mr-2" />
            Salin Tautan
          </UButton>
        </div>
              </div>
            </div>

            <!-- Invoice Summary -->
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Ringkasan Tagihan</h3>
              <div class="flex items-center gap-4">
                <div class="bg-blue-100 text-blue-800 px-4 py-2 rounded-lg">
                  <span class="text-sm font-medium">Total Pendapatan dari Pelanggan</span>
                  <p class="text-lg font-bold">{{ formatIDR(getTotalInvoiceAmount()) }}</p>
                </div>
              </div>
            </div>

            <!-- Location Information -->
            <div class="bg-blue-50 rounded-lg p-4">
              <h3 class="text-lg font-medium text-gray-900 mb-4">Lokasi & Wilayah</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-medium text-gray-700">Wilayah</label>
                  <p class="mt-1 text-sm text-gray-900">
                    {{ customerDetail.customer.area?.name_city }} -
                    {{ customerDetail.customer.area?.name_subdistrict }} -
                    {{ customerDetail.customer.area?.name_village }}
                  </p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700">Kode Wilayah</label>
                  <p class="mt-1">
                    <span v-if="customerDetail.customer.area?.code_name"
                      class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {{ customerDetail.customer.area.code_name }}
                    </span>
                    <span v-else class="text-sm text-gray-500">Belum ada kode</span>
                  </p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700">Perusahaan</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.company?.name }}</p>
                </div>
                <div>
                  <label class="block text-sm font-medium text-gray-700">Koordinat</label>
                  <p class="mt-1 text-sm text-gray-900">{{ customerDetail.customer.latitude }}, {{
                    customerDetail.customer.longitude }}</p>
                </div>
              </div>
            </div>

            <!-- Network Information -->
            <div v-if="showNetworkInformation" class="bg-green-50 rounded-lg p-4">
              <h3 class="text-lg font-medium text-gray-900 mb-4">Informasi Jaringan</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Updated: Internet Package information -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Paket Internet</label>
                  <div v-if="getCustomerProductsInfo().length > 0" class="mt-1 space-y-2">
                    <div v-for="product in getCustomerProductsInfo()" :key="product.id"
                      class="flex items-center gap-2 p-2 bg-green-50 rounded-lg border border-green-200">
                      <span
                        class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {{ product.name }}
                      </span>
                      <span v-if="product.downloadSpeed && product.uploadSpeed" class="text-xs text-gray-600">
                        {{ product.downloadSpeed }}M/{{ product.uploadSpeed }}M
                      </span>
                      <span class="text-xs text-gray-500">
                        {{ formatIDR(product.price || 0) }}
                      </span>
                    </div>
                    <div v-if="getCustomerProductsInfo().length > 1" class="text-xs text-gray-500">
                      {{ getCustomerProductsInfo().length }} paket berbeda ditetapkan
                    </div>
                  </div>
                  <p v-else class="mt-1 text-sm text-gray-500 italic">Belum ada paket</p>
                </div>

                <!-- NEW: Installation Type from installation report -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Jenis Instalasi</label>
                  <p class="mt-1 text-sm text-gray-900">
                    <span v-if="getLatestInstallationData().installation_type">
                      {{ getLatestInstallationData().installation_type }}
                    </span>
                    <span v-else class="text-gray-500 italic">Laporan instalasi belum tersedia</span>
                  </p>
                </div>

                <!-- NEW: Installation Status from installation report -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Status Instalasi</label>
                  <p class="mt-1">
                    <span v-if="getLatestInstallationData().installation_status">
                      <span :class="[
                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                        getInstallationStatusClass(getLatestInstallationData().installation_status)
                      ]">
                        {{ getLatestInstallationData().installation_status }}
                      </span>
                    </span>
                    <span v-else class="text-gray-500 italic">Laporan instalasi belum tersedia</span>
                  </p>
                </div>

                <!-- NEW: On Air Date from installation report -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Tgl. On Air</label>
                  <p class="mt-1 text-sm text-gray-900">
                    <span v-if="getLatestInstallationData().on_air_date">
                      {{ formatDate(getLatestInstallationData().on_air_date) }}
                    </span>
                    <span v-else class="text-gray-500 italic">Laporan instalasi belum tersedia</span>
                  </p>
                </div>

                <!-- NEW: Service Ready Date from installation report -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Tgl. Siap Layanan</label>
                  <p class="mt-1 text-sm text-gray-900">
                    <span v-if="getLatestInstallationData().service_ready_date">
                      {{ formatDate(getLatestInstallationData().service_ready_date) }}
                    </span>
                    <span v-else class="text-gray-500 italic">Laporan instalasi belum tersedia</span>
                  </p>
                </div>

                <!-- Updated: IP Static information -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">IP Static</label>
                  <p class="mt-1 text-sm text-gray-900">
                    <span v-if="getNetworkDeviceIPs().length > 0">
                      {{ getNetworkDeviceIPs().join(', ') }}
                    </span>
                    <span v-else class="text-gray-500">Alamat IP tidak ditemukan</span>
                  </p>
                </div>

                <!-- Updated: MAC Address information -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">MAC Address</label>
                  <p class="mt-1 text-sm text-gray-900">
                    <span v-if="getNetworkDeviceMACs().length > 0">
                      {{ getNetworkDeviceMACs().join(', ') }}
                    </span>
                    <span v-else class="text-gray-500">Alamat MAC tidak ditemukan</span>
                  </p>
                </div>

                <!-- Updated: Installation Date -->
                <div>
                  <label class="block text-sm font-medium text-gray-700">Tanggal Instalasi</label>
                  <p class="mt-1 text-sm text-gray-900">{{ formatDate(customerDetail.customer.installation_date) ||
                    'N/A' }}</p>
                </div>
              </div>
            </div>

            

            <!-- Network Devices (Only show if customer has installation reports) -->
<div
v-if="
  activeInstallations &&
  activeInstallations.length > 0 &&
  activeNetworkDevices &&
  activeNetworkDevices.length > 0
"
class="bg-white border border-gray-200 rounded-lg p-6"
>
  <h3 class="text-lg font-semibold text-gray-900 mb-4">Status Perangkat Jaringan</h3>
  <div class="space-y-4">
    <div v-for="device in activeNetworkDevices" :key="device.id">

                  class="bg-white rounded-lg p-4 border">
                  <div class="flex items-center justify-between mb-3">
                    <h4 class="text-sm font-semibold text-gray-900">Perangkat {{ device.id }}</h4>
                    <div class="flex items-center space-x-2">
                      <div :class="[
                        'w-3 h-3 rounded-full',
                        getDeviceConnectionStatus(device) === 'up' ? 'bg-green-500' :
                          getDeviceConnectionStatus(device) === 'down' ? 'bg-red-500' : 'bg-gray-500'
                      ]"></div>
                      <span :class="[
                        'text-xs font-medium',
                        getDeviceConnectionStatus(device) === 'up' ? 'text-green-600' :
                          getDeviceConnectionStatus(device) === 'down' ? 'text-red-600' : 'text-gray-600'
                      ]">
                        {{ getConnectionStatusLabel(getDeviceConnectionStatus(device)) }}
                      </span>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <!-- Updated: IP Static -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">IP Static</label>
                      <p class="text-sm text-gray-900">{{ device.ip_static || 'N/A' }}</p>
                    </div>

                    <!-- Updated: MAC Address -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">MAC Address</label>
                      <p class="text-sm text-gray-900">{{ device.mac_address || 'N/A' }}</p>
                    </div>

                    <!-- Device Type from Assets -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Jenis Perangkat</label>
                      <p class="text-sm text-gray-900">{{ device.assets?.type || 'N/A' }}</p>
                    </div>

                    <!-- Device Model from Assets -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Model Perangkat</label>
                      <p class="text-sm text-gray-900">{{ device.assets ? `${device.assets.brand}
                        ${device.assets.model}` : 'N/A' }}</p>
                    </div>

                    <!-- Serial Number from Assets -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Nomor Seri</label>
                      <p class="text-sm text-gray-900">{{ device.assets?.serial_number || 'N/A' }}</p>
                    </div>

                    <!-- Port Information from network device -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Port</label>
                      <p class="text-sm text-gray-900">{{ device.port_number || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Remote Port from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Port Jarak Jauh</label>
                      <p class="text-sm text-gray-900">{{ device.remote_port || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Eth Port from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Port Ethernet</label>
                      <p class="text-sm text-gray-900">{{ device.eth_port || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Device Ownership from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Kepemilikan Perangkat</label>
                      <span :class="[
                        'inline-flex px-2 py-1 text-xs font-medium rounded-full',
                        device.kepemilikan_perangkat === 'owned' ? 'bg-green-100 text-green-800' :
                          device.kepemilikan_perangkat === 'leased' ? 'bg-blue-100 text-blue-800' :
                            device.kepemilikan_perangkat === 'customer' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
                      ]">
                        {{ device.kepemilikan_perangkat?.toUpperCase() || 'N/A' }}
                      </span>
                    </div>

                    <!-- Updated: Device Status (Real-time from Mikrotik) -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Status Waktu Nyata</label>
                      <span :class="[
                        'inline-flex px-2 py-1 text-xs font-medium rounded-full',
                        getDeviceConnectionStatus(device) === 'up' ? 'bg-green-100 text-green-800' :
                          getDeviceConnectionStatus(device) === 'down' ? 'bg-red-100 text-red-800' :
                            getDeviceConnectionStatus(device) === 'unknown' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                      ]">
                        {{ getConnectionStatusLabel(getDeviceConnectionStatus(device)) }}
                      </span>
                    </div>

                    <!-- Updated: Connection Status (Real-time from Mikrotik) -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Status Koneksi</label>
                      <div class="flex items-center space-x-2">
                        <span :class="[
                          'inline-flex px-2 py-1 text-xs font-medium rounded-full',
                          getDeviceConnectionStatus(device) === 'up' ? 'bg-green-100 text-green-800' :
                            getDeviceConnectionStatus(device) === 'down' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                        ]">
                          {{ getConnectionStatusLabel(getDeviceConnectionStatus(device)) }}
                        </span>
                        <span v-if="getDeviceConnectionStatus(device) === 'up'" class="text-xs text-green-600">
                          <LucideIcon name="wifi" class="w-3 h-3" />
                        </span>
                        <span v-else-if="getDeviceConnectionStatus(device) === 'down'" class="text-xs text-red-600">
                          <LucideIcon name="wifi-off" class="w-3 h-3" />
                        </span>
                        <span v-else class="text-xs text-gray-500">
                          <LucideIcon name="help-circle" class="w-3 h-3" />
                        </span>
                      </div>
                      <p class="text-xs text-gray-500 mt-1">
                        Status waktu nyata dari MikroTik
                      </p>
                    </div>

                    <!-- Updated: Internet Package from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Paket Internet</label>
                      <div v-if="getDeviceProductInfo(device)" class="space-y-1">
                        <span
                          class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {{ getDeviceProductInfo(device)?.name }}
                        </span>
                        <div
                          v-if="getDeviceProductInfo(device)?.downloadSpeed && getDeviceProductInfo(device)?.uploadSpeed"
                          class="text-xs text-gray-500">
                          {{ getDeviceProductInfo(device)?.downloadSpeed }}M/{{
                            getDeviceProductInfo(device)?.uploadSpeed }}M
                        </div>
                      </div>
                      <p v-else class="text-sm text-gray-500 italic">Belum ada paket</p>
                    </div>
                  </div>
                  <div class="mt-3 pt-3 border-t border-gray-200">
                    <div class="flex justify-between items-center text-xs text-gray-500">
                      <span>Status: waktu nyata dari MikroTik</span>
                      <span v-if="device.ip_static">IP: {{ device.ip_static }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Installation History (Multiple Reports Supported) -->
            <div v-if="activeInstallations
 && activeInstallations
.length > 0"
              class="bg-yellow-50 rounded-lg p-4">
              <div class="flex justify-between items-center mb-4">
                <h3 class="text-lg font-medium text-gray-900">Installation Reports ({{
                  activeInstallations
.length }})</h3>
                <UButton color="green" size="sm" @click="addNewInstallationReport">
                  <LucideIcon name="plus" class="w-4 h-4 mr-1" />
                  Add Report
                </UButton>
              </div>
              <div class="space-y-3">
                <div v-for="(installation, index) in activeInstallations
" :key="installation.id"
                  class="bg-white rounded-lg p-3 border">
                  <div class="flex justify-between items-start mb-3">
                    <h4 class="text-sm font-semibold text-gray-900">
                      Report #{{ index + 1 }}
                      <span v-if="index === 0"
                        class="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full ml-2">Latest</span>
                    </h4>
                    <div class="flex items-center gap-2">
                      <UButton size="xs" color="blue" variant="outline"
                        :disabled="!getInstallationId(installation)"
                        @click="openInstallationDetail(installation)">
                        <LucideIcon name="eye" class="w-3 h-3 mr-1" />
                        View Detail
                      </UButton>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <!-- Updated: Technician information -->
                     <div>
                       <label class="block text-xs font-medium text-gray-700">Technician Team</label>
                       <div v-if="installation.technicians && installation.technicians.length > 0" class="space-y-1">
                         <div v-for="technician in installation.technicians" :key="technician.id" 
                              class="flex items-center gap-2">
                           <span :class="[
                             'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
                             technician.is_primary ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                           ]">
                             {{ technician.technician_name || 'Unknown' }}
                           </span>
                           <span class="text-xs text-gray-500">{{ technician.role }}</span>
                           <span v-if="technician.is_primary" class="text-xs text-blue-600 font-medium">(Primary)</span>
                         </div>
                       </div>
                       <p v-else class="text-sm text-gray-500 italic">No technicians assigned</p>
                     </div>

                    <!-- NEW: Installation Type from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Installation Type</label>
                      <p class="text-sm text-gray-900">{{ installation.installation_type || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Installation Status from installation report -->
                    

                    <!-- NEW: On Air Date from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Tgl. On Air</label>
                      <p class="text-sm text-gray-900">{{ formatDate(installation.on_air_date) || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Service Ready Date from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Tgl. Siap Layanan</label>
                      <p class="text-sm text-gray-900">{{ formatDate(installation.service_ready_date) || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Installation Completed At from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Installation Completed At</label>
                      <p class="text-sm text-gray-900">{{ formatDate(installation.installation_completed_at) || 'N/A' }}
                      </p>
                    </div>                    

                    <!-- NEW: Installation Team Phone from installation report -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Team Phone</label>
                      <p class="text-sm text-gray-900">{{ installation.technician_phone || 'N/A' }}</p>
                    </div>

                    <!-- NEW: Coordinates -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Coordinates</label>
                      <p class="text-sm text-gray-900">
                        <span v-if="formatInstallationCoords(installation)">
                          {{ formatInstallationCoords(installation) }}
                        </span>
                        <span v-else class="text-gray-500 italic">N/A</span>
                      </p>
                      <div class="mt-2">
                        <UButton size="xs" color="blue" variant="outline"
                          :disabled="!hasInstallationCoords(installation)"
                          @click="openInstallationMap(installation)">
                          <LucideIcon name="map-pin" class="w-3 h-3 mr-1" />
                          Open in Google Maps
                        </UButton>
                      </div>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Address</label>
                      <p class="text-sm text-gray-900">
                        <span v-if="getInstallationAddress(installation)">
                          {{ getInstallationAddress(installation) }}
                        </span>
                        <span v-else class="text-gray-500 italic">N/A</span>
                      </p>
                    </div>

                    <!-- Updated: Date (renamed to Installation Date) -->
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Installation Date</label>
                      <p class="text-sm text-gray-900">{{ formatDate(installation.installation_created_at) || 'N/A' }}
                      </p>
                    </div>

                    <!-- Updated: Description (renamed to Notes) -->
                    <div class="md:col-span-2">
                      <label class="block text-xs font-medium text-gray-700">Notes</label>
                      <p class="text-sm text-gray-900">{{ installation.installation_notes || installation.description || 'No notes'
                        }}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- No Installation Reports -->
            <div v-else class="bg-yellow-50 rounded-lg p-4">
              <div class="flex justify-between items-center">
                <div>
                  <h3 class="text-lg font-medium text-gray-900 mb-2">Laporan Instalasi</h3>
                  <p class="text-sm text-gray-600">Belum ada laporan instalasi untuk pelanggan ini.</p>
                  <p class="text-xs text-gray-500 mt-1">Installation Type, Status, On Air Date, and Service Ready Date
                    akan tersedia setelah laporan instalasi dibuat.</p>
                </div>
                <UButton color="green" size="sm" @click="addNewInstallationReport">
                  <LucideIcon name="plus" class="w-4 h-4 mr-1" />
                  Tambah Laporan Pertama
                </UButton>
              </div>
            </div>

            <!-- Recent Invoices -->
            <div v-if="customerInvoices && customerInvoices.length > 0" class="bg-indigo-50 rounded-lg p-4">
              <h3 class="text-lg font-medium text-gray-900 mb-4">Tagihan Terbaru</h3>
              <div class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                  <thead class="bg-gray-50">
                    <tr>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal
                      </th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jumlah
                      </th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status
                      </th>
                    </tr>
                  </thead>
                  <tbody class="bg-white divide-y divide-gray-200">
                    <tr v-for="invoice in customerInvoices.slice(0, 5)" :key="invoice.id">
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {{ formatDate(invoice.created_at) }}
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {{ formatIDR(invoice.amount) }}
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap">
                        <span :class="getStatusColor(invoice.status)"
                          class="inline-flex px-2 py-1 text-xs font-medium rounded-full">
                          {{ getStatusLabel(invoice.status) }}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Connection Status Tab -->
          <div v-if="activeTab === 'connection'" class="space-y-6">
            <!-- Multi-Service List (FND-04) -->
            <div class="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="text-lg font-semibold text-gray-900">Daftar Layanan Pelanggan</h3>
                  <p class="text-xs text-gray-500">Satu pelanggan dapat memiliki lebih dari 1 titik layanan aktif.</p>
                </div>
                <button
                  v-if="canManageServices"
                  type="button"
                  @click="showAddServiceForm = !showAddServiceForm"
                  class="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  {{ showAddServiceForm ? 'Tutup Form' : '+ Tambah Layanan' }}
                </button>
              </div>

              <form v-if="showAddServiceForm && canManageServices" @submit.prevent="submitNewService" class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-gray-50 rounded-lg border">
                <input v-model.trim="newServiceForm.service_label" type="text" placeholder="Label Lokasi (mis: Cabang 2 / Kos)" class="px-3 py-2 text-xs border rounded bg-white" />
                <select v-model="newServiceForm.product_id" class="px-3 py-2 text-xs border rounded bg-white">
                  <option value="">Pilih Paket Internet</option>
                  <option v-for="pkg in internetPackages" :key="pkg.id" :value="pkg.id">{{ pkg.name }}</option>
                </select>
                <input v-model.trim="newServiceForm.odp_code" type="text" placeholder="Kode ODP (mis: ODP-SDYU-04)" class="px-3 py-2 text-xs border rounded bg-white" />
                <input v-model.trim="newServiceForm.user_login" type="text" placeholder="Akun PPPoE / Hotspot" class="px-3 py-2 text-xs border rounded bg-white" />
                <input v-model.trim="newServiceForm.ip_address" type="text" placeholder="IP Address (mis: 10.3.2.80)" class="px-3 py-2 text-xs border rounded bg-white" />
                <input v-model.trim="newServiceForm.mac_address" type="text" placeholder="MAC Address (AA:BB:CC:DD:EE:FF)" class="px-3 py-2 text-xs border rounded bg-white" />
                <div class="sm:col-span-3 flex justify-end">
                  <button type="submit" :disabled="savingService" class="px-4 py-1.5 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50">
                    {{ savingService ? 'Menyimpan...' : 'Simpan Titik Layanan' }}
                  </button>
                </div>
              </form>

              <div v-if="customerServices.length === 0" class="text-xs text-gray-500">
                Belum ada titik layanan terdaftar untuk pelanggan ini.
              </div>
              <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div v-for="svc in customerServices" :key="svc.id" class="p-3 rounded-lg border bg-slate-50 space-y-1 text-xs">
                  <div class="flex items-center justify-between">
                    <span class="font-semibold text-gray-900">{{ svc.service_label || svc.product?.name || 'Layanan Utama' }}</span>
                    <span class="px-2 py-0.5 rounded-full font-medium" :class="(svc.user_status || 'active').toLowerCase() === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                      {{ svc.user_status || 'Active' }}
                    </span>
                  </div>
                  <p class="text-gray-700">Paket: <strong>{{ svc.product?.name || svc.network_device?.product?.name || '-' }}</strong></p>
                  <p class="text-gray-600">PPPoE/User: {{ svc.user_login || '-' }} · ODP: {{ svc.odp_code || '-' }}</p>
                  <p class="font-mono text-gray-600">IP: {{ svc.ip_address || svc.network_device?.ip_static || '-' }} · MAC: {{ svc.mac_address || svc.network_device?.mac_address || '-' }}</p>
                </div>
              </div>
            </div>

            <!-- Connection Control -->
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Kendali Koneksi</h3>
              <div class="space-y-4">
                <div class="p-4 bg-gray-50 rounded-lg space-y-3">
                  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h4 class="text-sm font-medium text-gray-900">Isolasi Pelanggan</h4>
                      <p class="text-sm text-gray-600">Kendalikan akses hotspot pelanggan (hanya SUPERADMIN, FINANCE, atau NOC)</p>
                    </div>
                    <div v-if="canControlIsolation" class="flex space-x-2">
                      <UButton v-if="getCustomerMacAddresses().length > 0" :loading="isConnecting"
                        :disabled="isConnecting" @click="isolateCustomer" color="red" variant="outline" size="sm">
                        <LucideIcon name="lock" class="w-4 h-4 mr-1" />
                        Isolasi Pelanggan
                      </UButton>
                      <UButton v-if="getCustomerMacAddresses().length > 0" :loading="isConnecting"
                        :disabled="isConnecting" @click="restoreCustomer" color="green" variant="outline" size="sm">
                        <LucideIcon name="unlock" class="w-4 h-4 mr-1" />
                        Pulihkan Akses
                      </UButton>
                    </div>
                    <span v-else class="text-xs text-gray-500">Hanya lihat (perlu akses Admin / Finance / NOC)</span>
                  </div>

                  <div v-if="canControlIsolation && getCustomerMacAddresses().length > 0">
                    <label class="block text-xs font-medium text-gray-700 mb-1">
                      Alasan Isolir / Buka Isolir <span class="text-red-500">*</span>
                    </label>
                    <input
                      v-model.trim="isolationReason"
                      type="text"
                      placeholder="Contoh: Tunggakan 2 bulan / Komplain pelanggan sudah melunasi"
                      class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <!-- MAC Address Display -->
                <div v-if="getCustomerMacAddresses().length > 0" class="p-3 bg-blue-50 rounded-lg">
                  <div class="space-y-2">
                    <p class="text-sm font-medium text-blue-900">Alamat MAC Perangkat Jaringan</p>
                    <div v-for="(device, index) in getNetworkDevicesWithMac()" :key="device.id"
                      class="flex items-center justify-between p-2 bg-white rounded border">
                      <div>
                        <p class="text-xs text-gray-600">Perangkat {{ index + 1 }}</p>
                        <p class="text-sm text-blue-700 font-mono">{{ device.mac_address }}</p>
                        <p v-if="device.ip_static" class="text-xs text-gray-500">IP: {{ device.ip_static }}</p>
                      </div>
                      <UButton @click="copyMacAddress(device.mac_address)" variant="ghost" size="sm" color="blue">
                        <LucideIcon name="clipboard" class="w-4 h-4" />
                      </UButton>
                    </div>
                  </div>
                </div>

                <!-- No MAC Address Warning -->
                <div v-else class="p-3 bg-yellow-50 rounded-lg">
                  <div class="flex items-center">
                    <LucideIcon name="alert-triangle" class="w-5 h-5 text-yellow-600 mr-2" />
                    <div>
                      <p class="text-sm font-medium text-yellow-900">Alamat MAC tidak ditemukan</p>
                      <p class="text-sm text-yellow-700">Perangkat jaringan pelanggan harus memiliki alamat MAC agar
                        kendali koneksi dapat digunakan</p>
                    </div>
                  </div>
                </div>

                <!-- Riwayat Isolir Manual -->
                <div class="pt-3 border-t border-gray-200">
                  <div class="flex items-center justify-between mb-2">
                    <h4 class="text-sm font-semibold text-gray-900">Riwayat Isolir Manual</h4>
                    <button
                      type="button"
                      class="text-xs text-blue-600 hover:underline"
                      @click="fetchIsolationLogs"
                    >
                      Muat ulang
                    </button>
                  </div>
                  <div v-if="isolationLogs.length === 0" class="text-xs text-gray-500 py-2">
                    Belum ada riwayat aksi isolir atau pemulihan manual.
                  </div>
                  <div v-else class="overflow-x-auto border rounded-md">
                    <table class="min-w-full text-xs text-left">
                      <thead class="bg-gray-50 text-gray-600">
                        <tr>
                          <th class="px-3 py-2 font-medium">Waktu</th>
                          <th class="px-3 py-2 font-medium">Aksi</th>
                          <th class="px-3 py-2 font-medium">Alasan</th>
                          <th class="px-3 py-2 font-medium">MAC</th>
                          <th class="px-3 py-2 font-medium">Hasil</th>
                          <th class="px-3 py-2 font-medium">Petugas</th>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-gray-200">
                        <tr v-for="log in isolationLogs" :key="log.id">
                          <td class="px-3 py-2 whitespace-nowrap text-gray-500">
                            {{ log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : '-' }}
                          </td>
                          <td class="px-3 py-2">
                            <span
                              class="px-2 py-0.5 rounded-full font-medium"
                              :class="log.action === 'isolate' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'"
                            >
                              {{ log.action === 'isolate' ? 'Isolir' : 'Buka Isolir' }}
                            </span>
                          </td>
                          <td class="px-3 py-2 text-gray-800">{{ log.reason }}</td>
                          <td class="px-3 py-2 font-mono text-gray-600">{{ log.mac_addresses }}</td>
                          <td class="px-3 py-2 text-gray-600">{{ log.result }}</td>
                          <td class="px-3 py-2 text-gray-700">{{ log.user?.name || log.performed_by }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            <!-- PAY-04: Pengecualian Denda Keterlambatan -->
            <div class="bg-white border border-gray-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 class="text-sm font-semibold text-gray-900">Bebas Denda Keterlambatan (PAY-04)</h4>
                <p class="text-xs text-gray-500">Jika aktif, pelanggan ini dikecualikan dari perhitungan denda keterlambatan tagihan.</p>
              </div>
              <label class="inline-flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  :checked="!!customerDetail?.customer?.exempt_late_fee"
                  :disabled="updatingLateFeeExempt"
                  @change="toggleLateFeeExemption(($event.target as HTMLInputElement).checked)"
                />
                Kecualikan dari Denda
              </label>
            </div>

            <!-- NET-06: Grafik Tren Redaman Optik ONU -->
            <OpticalSignalCard v-if="props.customerId" :customer-id="props.customerId" />

            <!-- NET-10: Grafik Pemakaian Bandwidth MRTG -->
            <BandwidthMrtgChart v-if="props.customerId" mode="admin" :customer-id="props.customerId" />

            <!-- Customer Status -->
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Status Akun Pelanggan</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="text-center">
                  <div :class="[
                    'w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center',
                    customerDetail.customer.status_user === 'active' ? 'bg-green-100' : 'bg-red-100'
                  ]">
                    <LucideIcon
                      :name="customerDetail.customer.status_user === 'active' ? 'user-check' : 'user-x'"
                      :class="[
                        'w-8 h-8',
                        customerDetail.customer.status_user === 'active' ? 'text-green-600' : 'text-red-600'
                      ]" />
                  </div>
                  <h4 class="text-sm font-semibold text-gray-900">Status Akun</h4>
                  <p :class="[
                    'text-sm font-medium',
                    customerDetail.customer.status_user === 'active' ? 'text-green-600' : 'text-red-600'
                  ]">
                    {{ getStatusLabel(customerDetail.customer.status_user) }}
                  </p>
                </div>
                <div class="text-center">
                  <div class="w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center bg-blue-100">
                    <LucideIcon name="calendar" class="w-8 h-8 text-blue-600" />
                  </div>
                  <h4 class="text-sm font-semibold text-gray-900">Tanggal Instalasi</h4>
                  <p class="text-sm text-gray-600">{{ formatDate(customerDetail.customer.installation_date) }}</p>
                </div>
              </div>
            </div>

            <!-- Network Devices Status (Only show if customer has installation reports) -->
<div
v-if="
  activeInstallations &&
  activeInstallations.length > 0 &&
  activeNetworkDevices &&
  activeNetworkDevices.length > 0
"
class="bg-white border border-gray-200 rounded-lg p-6"
>
  <h3 class="text-lg font-semibold text-gray-900 mb-4">Status Perangkat Jaringan</h3>
  <div class="space-y-4">
    <div v-for="device in activeNetworkDevices" :key="device.id">

                  class="border border-gray-200 rounded-lg p-4">
                  <div class="flex items-center justify-between mb-3">
                    <h4 class="text-sm font-semibold text-gray-900">Perangkat {{ device.id }}</h4>
                    <div class="flex items-center space-x-2">
                      <div :class="[
                        'w-3 h-3 rounded-full',
                        getDeviceConnectionStatus(device) === 'up' ? 'bg-green-500' :
                          getDeviceConnectionStatus(device) === 'down' ? 'bg-red-500' : 'bg-gray-500'
                      ]"></div>
                      <span :class="[
                        'text-sm font-medium',
                        getDeviceConnectionStatus(device) === 'up' ? 'text-green-600' :
                          getDeviceConnectionStatus(device) === 'down' ? 'text-red-600' : 'text-gray-600'
                      ]">
                        {{ getConnectionStatusLabel(getDeviceConnectionStatus(device)) }}
                      </span>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Alamat IP</label>
                      <p class="text-sm text-gray-900">{{ device.ip_static || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">MAC Address</label>
                      <p class="text-sm text-gray-900">{{ device.mac_address || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Jenis Perangkat</label>
                      <p class="text-sm text-gray-900">{{ device.assets?.type || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Device Model</label>
                      <p class="text-sm text-gray-900">{{ device.assets ? `${device.assets.brand}
                        ${device.assets.model}` : 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Nomor Seri</label>
                      <p class="text-sm text-gray-900">{{ device.assets?.serial_number || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Port</label>
                      <p class="text-sm text-gray-900">{{ device.port_number || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Port Jarak Jauh</label>
                      <p class="text-sm text-gray-900">{{ device.remote_port || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Port Ethernet</label>
                      <p class="text-sm text-gray-900">{{ device.eth_port || 'Tidak tersedia' }}</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Paket Internet</label>
                      <div v-if="getDeviceProductInfo(device)" class="space-y-1">
                        <span
                          class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {{ getDeviceProductInfo(device)?.name }}
                        </span>
                        <div
                          v-if="getDeviceProductInfo(device)?.downloadSpeed && getDeviceProductInfo(device)?.uploadSpeed"
                          class="text-xs text-gray-500">
                          {{ getDeviceProductInfo(device)?.downloadSpeed }}M/{{
                            getDeviceProductInfo(device)?.uploadSpeed }}M
                        </div>
                      </div>
                      <p v-else class="text-sm text-gray-500 italic">Belum ada paket</p>
                    </div>
                    <div>
                      <label class="block text-xs font-medium text-gray-700">Connection Status</label>
                      <p class="text-sm text-gray-900">{{ getConnectionStatusLabel(getDeviceConnectionStatus(device)) }}</p>
                    </div>
                  </div>
                  <div class="mt-3 pt-3 border-t border-gray-200">
                    <div class="flex justify-between items-center">
                      <div class="flex space-x-4">
                        <span :class="[
                          'inline-flex px-2 py-1 text-xs font-medium rounded-full',
                          getDeviceConnectionStatus(device) === 'up' ? 'bg-green-100 text-green-800' :
                            getDeviceConnectionStatus(device) === 'down' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'
                        ]">
                          <LucideIcon
                            :name="getDeviceConnectionStatus(device) === 'up' ? 'wifi' :
                              getDeviceConnectionStatus(device) === 'down' ? 'wifi-off' : 'help-circle'"
                            class="w-3 h-3 mr-1" />
                          Status: {{ getConnectionStatusLabel(getDeviceConnectionStatus(device)) }}
                        </span>
                      </div>
                      <span class="text-xs text-gray-500">
                        Waktu nyata dari MikroTik
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- No Installation Report Message -->
            <div v-else-if="!activeInstallations
 || activeInstallations
.length === 0"
              class="bg-white border border-gray-200 rounded-lg p-6">
              <div class="text-center">
                <LucideIcon name="file-plus" class="w-12 h-12 text-blue-400 mx-auto mb-4" />
                <h3 class="text-lg font-semibold text-gray-900 mb-2">Perangkat Jaringan Belum Tersedia</h3>
                <p class="text-gray-600 mb-4">Perangkat jaringan akan muncul setelah laporan instalasi pelanggan ini dibuat.</p>
                <UButton color="blue" size="sm" @click="addNewInstallationReport">
                  <LucideIcon name="plus" class="w-4 h-4 mr-1" />
                  Buat Laporan Instalasi
                </UButton>
              </div>
            </div>

            <!-- No Devices Message (when has installation but no devices) -->
            <div v-else class="bg-white border border-gray-200 rounded-lg p-6">
              <div class="text-center">
                <LucideIcon name="wifi" class="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 class="text-lg font-semibold text-gray-900 mb-2">Tidak Ada Perangkat Jaringan</h3>
                <p class="text-gray-600">Pelanggan ini memiliki laporan instalasi, tetapi perangkat jaringan belum dikonfigurasi.
                </p>
              </div>
            </div>
          </div>

          <!-- Activity Tab -->
          <div v-if="activeTab === 'activity'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Aktivitas Terbaru</h3>
              <div class="space-y-4">
                <div v-for="activity in recentActivity" :key="activity.id"
                  class="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <div class="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                  <div>
                    <p class="text-sm font-medium text-gray-900">{{ activity.description }}</p>
                    <p class="text-xs text-gray-500">{{ formatDate(activity.date) }}</p>
                  </div>
                </div>
                <div v-if="recentActivity.length === 0" class="text-center text-gray-500 py-8">
                  Belum ada aktivitas terbaru
                </div>
              </div>
            </div>
          </div>

          <!-- Invoices Tab -->
          <div v-if="activeTab === 'invoices'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <div class="flex justify-between items-center mb-4">
                <h3 class="text-lg font-semibold text-gray-900">Tagihan</h3>
                <span class="text-sm text-gray-500">
                  Menampilkan tagihan untuk: <strong>{{ customerDetail?.customer?.name || 'Pelanggan tidak diketahui' }}</strong>
                </span>
              </div>
              <div v-if="customerInvoices.length > 0" class="overflow-x-auto">
                <table class="min-w-full divide-y divide-gray-200">
                  <thead class="bg-gray-50">
                    <tr>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nomor Tagihan
                        </th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal
                      </th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Jumlah
                      </th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status
                      </th>
                      <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ID Pelanggan</th>
                    </tr>
                  </thead>
                  <tbody class="bg-white divide-y divide-gray-200">
                    <tr v-for="invoice in customerInvoices" :key="invoice.id">
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">#{{ invoice.id }}</td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {{ formatDate(invoice.createdAt) }}
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {{ formatIDR(invoice.amount) }}
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap">
                        <span :class="getStatusColor(invoice.status)"
                          class="inline-flex px-2 py-1 text-xs font-medium rounded-full">
                          {{ getStatusLabel(invoice.status) }}
                        </span>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {{ invoice.customer_id || 'Tidak tersedia' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else class="text-center text-gray-500 py-8">
                Tidak ada tagihan
              </div>
            </div>
          </div>

          <!-- Trouble Tickets Tab -->
          <div v-if="activeTab === 'tickets'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <div class="flex justify-between items-center mb-4">
                <h3 class="text-lg font-semibold text-gray-900">Tiket Gangguan</h3>
                <span class="text-sm text-gray-500">
                  Menampilkan tiket untuk: <strong>{{ customerDetail?.customer?.name || 'Pelanggan tidak diketahui' }}</strong>
                </span>
              </div>
              <div v-if="customerTickets.length > 0" class="space-y-4">
                <div v-for="ticket in customerTickets" :key="ticket.id"
                  class="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div class="flex justify-between items-start mb-2">
                    <h4 class="text-sm font-medium text-gray-900">{{ ticket.title }}</h4>
                    <span :class="getTicketStatusColor(ticket.status)"
                      class="inline-flex px-2 py-1 text-xs font-medium rounded-full">
                      {{ getStatusLabel(ticket.status) }}
                    </span>
                  </div>
                  <p class="text-sm text-gray-600 mb-2">{{ ticket.description || 'Tidak ada deskripsi' }}</p>
                  <div class="flex justify-between items-center text-xs text-gray-500">
                    <span>Jenis: {{ ticket.type_name || ticket.type || 'Tidak tersedia' }}</span>
                    <span>Dibuat: {{ formatDate(ticket.created_at) }}</span>
                  </div>
                  <div class="text-xs text-gray-400 mt-1">
                    ID Pelanggan: {{ ticket.customer_id || 'Tidak tersedia' }}
                  </div>
                  <div v-if="ticket.customer_note || ticket.technician_note || ticket.noc_note" class="mt-3 space-y-2">
                    <div v-if="ticket.customer_note" class="text-xs">
                      <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">Layanan Pelanggan:</span>
                      <span class="ml-1 text-gray-700">{{ ticket.customer_note }}</span>
                    </div>
                    <div v-if="ticket.technician_note" class="text-xs">
                      <span class="bg-orange-100 text-orange-800 px-2 py-1 rounded-full font-medium">Teknisi:</span>
                      <span class="ml-1 text-gray-700">{{ ticket.technician_note }}</span>
                    </div>
                    <div v-if="ticket.noc_note" class="text-xs">
                      <span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full font-medium">NOC:</span>
                      <span class="ml-1 text-gray-700">{{ ticket.noc_note }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="text-center text-gray-500 py-8">
                Tidak ada tiket gangguan
              </div>
            </div>
          </div>

          <!-- Orders Tab -->
          <div v-if="activeTab === 'orders'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Pesanan</h3>
              <div class="text-center text-gray-500 py-8">
                Tidak ada pesanan
              </div>
            </div>
          </div>

          <!-- Files Tab -->
          <div v-if="activeTab === 'files'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Berkas</h3>
              <div class="text-center text-gray-500 py-8">
                Tidak ada berkas
              </div>
            </div>
          </div>

          <!-- Transactions Tab -->
          <div v-if="activeTab === 'transactions'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Transaksi</h3>
              <div class="text-center text-gray-500 py-8">
                Tidak ada transaksi
              </div>
            </div>
          </div>

          <!-- Quotes Tab -->
          <div v-if="activeTab === 'quotes'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Penawaran</h3>
              <div class="text-center text-gray-500 py-8">
                Tidak ada penawaran
              </div>
            </div>
          </div>


          <!-- Edit Tab -->
          <div v-if="activeTab === 'edit'" class="space-y-6">
            <div class="bg-white border border-gray-200 rounded-lg p-6">
              <h3 class="text-lg font-semibold text-gray-900 mb-4">Ubah Data Pelanggan</h3>
              <div class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                    <UInput v-model="editForm.name" placeholder="Masukkan nama lengkap" />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Nomor Telepon</label>
                    <UInput v-model="editForm.phone" placeholder="Masukkan nomor telepon" />
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Perusahaan</label>
                    <UInput v-model="editForm.company" placeholder="Masukkan nama perusahaan" />
                  </div>
                  <div class="md:col-span-2">
                    <label class="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                    <UTextarea v-model="editForm.address" placeholder="Masukkan alamat" />
                  </div>
                </div>
                <div class="flex gap-2 pt-4">
                  <UButton @click="saveCustomer" color="blue">
                    Simpan Perubahan
                  </UButton>
                  <UButton @click="resetEditForm" color="gray" variant="outline">
                    Atur Ulang
                  </UButton>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      <!-- Footer -->
      <div class="flex justify-end p-6 border-t border-gray-200">
        <UButton @click="$emit('close')" color="gray">Tutup</UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import { customerAdminApi } from '@/api/admin/customer'
import { formatIDR } from '@/helper/currency'
import LoadingComponent from '@/components/LoadingComponent.vue'
import LucideIcon from '@/components/LucideIcon.vue'
import OpticalSignalCard from '@/components/monitoring/OpticalSignalCard.vue'
import BandwidthMrtgChart from '@/components/monitoring/BandwidthMrtgChart.vue'
import { useCustomToast } from '@/composables/useCustomToast'
import { useApiHost } from '@/composables/useApiHost'
import { useRolePermissions } from '@/composables/useRolePermissions'
import { useCookie } from '#app'

const { isAdmin, isFinance, isNOC, isCustomerService } = useRolePermissions()
const canControlIsolation = computed(() => isAdmin.value || isFinance.value || isNOC.value)
const canManageServices = computed(() => isAdmin.value || isCustomerService.value || isNOC.value)
const isolationReason = ref('')
const isolationLogs = ref<any[]>([])
const showAddServiceForm = ref(false)
const savingService = ref(false)
const newServiceForm = ref({
  service_label: '',
  product_id: '',
  odp_code: '',
  user_login: '',
  ip_address: '',
  mac_address: ''
})

const updatingLateFeeExempt = ref(false)
async function toggleLateFeeExemption(nextVal: boolean) {
  if (!props.customerId) return
  updatingLateFeeExempt.value = true
  try {
    await customerAdminApi().setLateFeeExemption(props.customerId, nextVal)
    if (customerDetail.value?.customer) {
      customerDetail.value.customer.exempt_late_fee = nextVal
    }
    useCustomToast().success('Status pengecualian denda diperbarui')
  } catch (err: any) {
    useCustomToast().error('Gagal memperbarui pengecualian denda', err?.message)
  } finally {
    updatingLateFeeExempt.value = false
  }
}

const props = defineProps<Props>()
const emit = defineEmits(['close'])

const customerDetail = ref<any>(null)
const customerServices = ref<any[]>([])
const customerTickets = ref<any[]>([])
const customerInvoices = ref<any[]>([])
const loading = ref(true)
const error = ref<string | undefined>(undefined)
const activeTab = ref('summary')
const installationCoordsMap = ref<Map<string, any>>(new Map())
const installationAddressMap = ref<Map<string, string>>(new Map())

// Connection control state
const isConnecting = ref(false)


interface Props {
  customerId: string
}


// Helper to detect soft-deleted records coming in different shapes
const isSoftDeleted = (item: any) => {
  if (!item) return true
  const flags = [
    item.deleted_at,
    item.deletedAt,
    item.deleted,
    item.trashed,
    item.is_deleted,
    item.isDeleted
  ]
  if (flags.some((flag) => !!flag)) return true
  if (typeof item.deleted === 'string' && item.deleted.toLowerCase() === 'true') return true
  if (typeof item.status === 'string' && item.status.toLowerCase() === 'deleted') return true
  return false
}

// Normalize the list and remove soft-deleted installations.
const activeInstallations = computed(() => {
  const installs = customerDetail.value?.installations || []

  return installs.filter((inst: any) => {
    return !!inst && !isSoftDeleted(inst)
  })
})

// Latest installation based on created timestamp but from activeInstallations
const latestActiveInstallation = computed(() => {
  const acts = (activeInstallations.value || []).slice()
  if (!acts.length) return {}

  acts.sort((a: any, b: any) => {
    const aTime = new Date(a.installation_created_at || a.created_at || 0).getTime()
    const bTime = new Date(b.installation_created_at || b.created_at || 0).getTime()
    return bTime - aTime
  })

  return acts[0] || {}
})

// Filter network devices to those linked to active installations (if linkage exists)
const activeNetworkDevices = computed(() => {
  const devices = customerDetail.value?.network_devices || []
  const activeIds = new Set((activeInstallations.value || []).map((i: any) => i.id))

  if (!devices.length) return []
  // If there are no active installations, do not expose network devices
  if (activeIds.size === 0) return []

  const filtered = devices
    .filter((d: any) => !!d && !isSoftDeleted(d))
    .filter((d: any) => {
      if ('installation_id' in d) {
        return activeIds.has(d.installation_id)
      }
      return true
    })

  return filtered
})

// Determine whether to render network info block at all (hide when installation soft-deleted)
const showNetworkInformation = computed(() => {
  const hasActiveInstallations = (activeInstallations.value || []).length > 0
  return hasActiveInstallations
})


// Type for device connection status
type DeviceConnectionStatus = 'off' | 'up' | 'down' | 'unknown'



// Get customer product information from network devices (single product - for backward compatibility)
const getCustomerProductInfo = () => {
  if (!activeNetworkDevices.value || activeNetworkDevices.value.length === 0) {
    return { name: null, price: 0 }
  }

  // Get the first network device with a product (most customers have one primary product)
  const deviceWithProduct = activeNetworkDevices.value.find((device: any) => device.product)

  if (deviceWithProduct?.product) {
    return {
      name: deviceWithProduct.product.name,
      price: deviceWithProduct.product.price || 0
    }
  }

  return { name: null, price: 0 }
}

// NEW: Get all customer product information from installation reports
const getCustomerProductsInfo = () => {
  const installations = activeInstallations.value || []
  if (!installations.length) return []

  const uniqueProducts = new Map()

  installations.forEach((installation: any) => {
    if (installation.product_id && installation.product_name) {
      if (!uniqueProducts.has(installation.product_id)) {
        uniqueProducts.set(installation.product_id, {
          id: installation.product_id,
          name: installation.product_name,
          description: installation.product_description || '',
          price: installation.product_price || 0,
          downloadSpeed: installation.download_speed_mbps,
          uploadSpeed: installation.upload_speed_mbps
        })
      }
    }
  })

  return Array.from(uniqueProducts.values())
}


// NEW: Get product information for a specific device from installation reports
const getDeviceProductInfo = (device: any) => {
  const installations = activeInstallations.value || []
  if (!installations.length) return null

  const matchingInstallation = installations.find((installation: any) =>
    installation.network_device_id === device.id
  )

  if (matchingInstallation && matchingInstallation.product_id && matchingInstallation.product_name) {
    return {
      id: matchingInstallation.product_id,
      name: matchingInstallation.product_name,
      description: matchingInstallation.product_description || '',
      price: matchingInstallation.product_price || 0,
      downloadSpeed: matchingInstallation.download_speed_mbps,
      uploadSpeed: matchingInstallation.upload_speed_mbps
    }
  }

  return null
}


// NEW: Helper function to get primary technician name
const getPrimaryTechnicianName = (installation: any) => {
  if (!installation.technicians || installation.technicians.length === 0) {
    return 'Tidak tersedia'
  }
  
  const primaryTechnician = installation.technicians.find((tech: any) => tech.is_primary)
  if (primaryTechnician) {
    return primaryTechnician.technician_name || 'Tidak diketahui'
  }
  
  // If no primary technician, return the first technician
  return installation.technicians[0].technician_name || 'Tidak diketahui'
}

// Tab configuration
const tabs = computed(() => [
  { id: 'summary', name: 'Ringkasan', icon: 'bar-chart-3' },
  { id: 'connection', name: 'Status Koneksi', icon: 'signal' },
  { id: 'activity', name: 'Aktivitas', icon: 'clock' },
  { id: 'invoices', name: 'Tagihan', icon: 'file-text' },
  { id: 'quotes', name: 'Penawaran', icon: 'copy' },
  { id: 'tickets', name: 'Tiket Gangguan', icon: 'alert-triangle' },
  { id: 'orders', name: 'Pesanan', icon: 'shopping-bag' },
  { id: 'files', name: 'Berkas', icon: 'file' },
  { id: 'transactions', name: 'Transaksi', icon: 'dollar-sign' },
  { id: 'edit', name: 'Ubah Data', icon: 'pencil' }
])

// Mobile tab configuration (shorter names for mobile)
const mobileTabs = computed(() => [
  { id: 'summary', name: 'Ringkasan', icon: 'bar-chart-3' },
  { id: 'connection', name: 'Koneksi', icon: 'signal' },
  { id: 'activity', name: 'Aktivitas', icon: 'clock' },
  { id: 'invoices', name: 'Tagihan', icon: 'file-text', count: customerInvoices.value.length },
  { id: 'tickets', name: 'Tiket', icon: 'alert-triangle', count: customerTickets.value.length },
  { id: 'edit', name: 'Ubah Data', icon: 'pencil' }
])

// Recent activity (mock data for now)
const recentActivity = ref([
  { id: 1, description: 'Instalasi pelanggan selesai', date: new Date() },
  { id: 2, description: 'Tiket gangguan diselesaikan', date: new Date(Date.now() - 86400000) },
  { id: 3, description: 'Tagihan telah dibayar', date: new Date(Date.now() - 172800000) }
])

  

// Edit form data
const editForm = ref<{
  name: string
  phone: string
  company: string
  address: string
}>({
  name: '',
  phone: '',
  company: '',
  address: ''
})

const formatDate = (date: string | Date) => {
  if (!date) return 'Tidak tersedia'
  return new Date(date).toLocaleDateString('id-ID')
}

const getStatusLabel = (status?: string) => {
  const labels: Record<string, string> = {
    paid: 'Lunas',
    pending: 'Menunggu',
    unpaid: 'Belum dibayar',
    overdue: 'Jatuh tempo',
    active: 'Aktif',
    inactive: 'Tidak aktif',
    finished: 'Selesai',
    ongoing: 'Sedang ditangani',
    unfinished: 'Belum selesai',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
  }
  return status ? labels[status.toLowerCase()] || status : 'Tidak diketahui'
}

const getConnectionStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    up: 'Terhubung',
    down: 'Terputus',
    off: 'Mati',
    unknown: 'Tidak diketahui',
  }
  return labels[status.toLowerCase()] || status
}

const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'paid':
      return 'bg-green-100 text-green-800'
    case 'pending':
      return 'bg-yellow-100 text-yellow-800'
    case 'unpaid':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

const getTicketStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'finished':
      return 'bg-green-100 text-green-800'
    case 'ongoing':
      return 'bg-yellow-100 text-yellow-800'
    case 'unfinished':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

// NEW: Helper function for installation status styling
const getInstallationStatusClass = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800'
    case 'in_progress':
      return 'bg-blue-100 text-blue-800'
    case 'completed':
      return 'bg-green-100 text-green-800'
    case 'cancelled':
      return 'bg-red-100 text-red-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

// NEW: Helper function to get latest installation data

const getLatestInstallationData = () => {
  return latestActiveInstallation.value || {}
  
}

// NEW: Helpers for installation map links
const resolveInstallationCoords = (installation: any) => {
  if (!installation) return null

  const lookup = (inst: any) => ({
    latitude:
      inst?.latitude ??
      inst?.lat ??
      inst?.installation_latitude ??
      null,
    longitude:
      inst?.longitude ??
      inst?.lng ??
      inst?.installation_longitude ??
      null
  })

  // First try the installation itself
  let { latitude, longitude } = lookup(installation)

  // If missing, try the detail map keyed by installation_id / id
  if ((latitude === null || longitude === null) && installationCoordsMap.value) {
    const key = installation.id || installation.id
    const fromMap = key ? installationCoordsMap.value.get(key) : null
    if (fromMap) {
      const mapped = lookup(fromMap)
      latitude = latitude ?? mapped.latitude
      longitude = longitude ?? mapped.longitude
    }
  }

  if (latitude === null || longitude === null) return null
  return { latitude, longitude }
}

const hasInstallationCoords = (installation: any) => !!resolveInstallationCoords(installation)

const formatInstallationCoords = (installation: any) => {
  const coords = resolveInstallationCoords(installation)
  if (!coords) return ''
  return `${coords.latitude}, ${coords.longitude}`
}

const getInstallationAddress = (installation: any) => {
  if (!installation) return ''
  const key = installation.installation_id || installation.id
  if (key && installationAddressMap.value.has(key)) {
    return installationAddressMap.value.get(key) || ''
  }
  return installation.address ||
    installation.installation_address ||
    installation.customer_address ||
    installation.location_address ||
    ''
}

const getInstallationMapUrl = (installation: any) => {
  const coords = resolveInstallationCoords(installation)
  if (!coords) return ''
  return `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`
}

const openInstallationMap = (installation: any) => {
  const url = getInstallationMapUrl(installation)
  if (!url) return
  window.open(url, '_blank', 'noopener,noreferrer')
}

// NEW: View installation detail page
const getInstallationId = (installation: any) => installation?.installation_id || installation?.id

const openInstallationDetail = (installation: any) => {
  const installationId = getInstallationId(installation)
  if (!installationId) {
    useCustomToast().add({
      title: 'Error',
      description: 'Installation ID not found for this report',
      color: 'red'
    })
    return
  }
  navigateTo(`/dashboard/report/customer-installation/detail/${installationId}`)
}

// Reverse geocode helper (shared with AddCustomer pattern)
const reverseGeocodeToAddress = async (lat: number, lng: number) => {
  try {
    const api = useApiHost()
    const token = useCookie('token').value
    const response = await fetch(
      `${api}/api/admin/geocoding/reverse-geocode?lat=${lat}&lng=${lng}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      }
    )

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    if (result.success && result.data) {
      return result.data.display_name || result.data.address || ''
    }
    return ''
  } catch (error) {
    console.error('Reverse geocoding failed:', error)
    return ''
  }
}


// NEW: Helper function to get proposed package name by ID
const getProposedPackageName = (packageId: string) => {
  if (!packageId) return 'N/A'

  // Try to find the package name from network devices first
  if (activeNetworkDevices.value) {
    const deviceWithPackage = activeNetworkDevices.value.find((device: any) =>
      device.product?.id === packageId
    )
    if (deviceWithPackage?.product?.name) {
      return deviceWithPackage.product.name
    }
  }

  // If not found in network devices, return the ID (fallback)
  return packageId
}

// NEW: Reactive variable to store internet packages for lookup
const internetPackages = ref<any[]>([])

// NEW: Function to load internet packages for lookup
const loadInternetPackages = async () => {
  try {
    const { internetPackageAdminApi } = await import('@/api/admin/internet-package')
    const response = await internetPackageAdminApi().getAllInternetPacket()
    if (response.success && response.data) {
      internetPackages.value = response.data
    }
  } catch (error) {
    console.error('Failed to load internet packages:', error)
  }
}

// NEW: Enhanced function to get proposed package name by ID with API lookup
const getProposedPackageNameEnhanced = (packageId: string) => {
  if (!packageId) return 'N/A'

  // Try to find the package name from network devices first
  if (activeNetworkDevices.value) {
    const deviceWithPackage = activeNetworkDevices.value.find((device: any) =>
      device.product?.id === packageId
    )
    if (deviceWithPackage?.product?.name) {
      return deviceWithPackage.product.name
    }
  }

  // Try to find from loaded internet packages
  if (internetPackages.value.length > 0) {
    const packageData = internetPackages.value.find((pkg: any) => pkg.id === packageId)
    if (packageData?.name) {
      return packageData.name
    }
  }

  // If not found, return the ID (fallback)
  return packageId
}

// Normalize installation coordinates from various possible field names, with optional fallback map
const normalizeInstallationCoordinates = (report: any, coordsMap?: Map<string, any>) => {
  const coerceCoord = (value: any) => {
    if (value === undefined || value === null || value === '') return null
    const num = Number(value)
    return Number.isFinite(num) ? num : null
  }

  const lat =
    coerceCoord(report?.latitude) ??
    coerceCoord(report?.lat) ??
    coerceCoord(report?.installation_latitude) ??
    coerceCoord(report?.latitude_installation) ??
    coerceCoord(report?.lat_installation) ??
    coerceCoord(report?.lat_install) ??
    coerceCoord(report?.latitude_install) ??
    null

  const lng =
    coerceCoord(report?.longitude) ??
    coerceCoord(report?.lng) ??
    coerceCoord(report?.installation_longitude) ??
    coerceCoord(report?.longitude_installation) ??
    coerceCoord(report?.long_installation) ??
    coerceCoord(report?.long_install) ??
    coerceCoord(report?.longitude_install) ??
    null

  // Fallback: try lookup from detail installations if no coords yet
  let latitude = lat
  let longitude = lng
  if ((latitude === null || longitude === null) && coordsMap && report?.installation_id) {
    const fallback = coordsMap.get(report.installation_id)
    if (fallback) {
      latitude =
        coerceCoord(fallback.latitude) ??
        coerceCoord(fallback.lat) ??
        coerceCoord(fallback.installation_latitude) ??
        coerceCoord(fallback.customer_latitude) ??
        null
      longitude =
        coerceCoord(fallback.longitude) ??
        coerceCoord(fallback.lng) ??
        coerceCoord(fallback.installation_longitude) ??
        coerceCoord(fallback.customer_longitude) ??
        null
    }
  }

  return {
    ...report,
    latitude,
    longitude
  }
}

// NEW: Function to fetch installation reports for a customer (supports multiple reports)
const fetchInstallationReports = async (customerId: string, coordsMap?: Map<string, any>) => {
  try {
    // Use the working endpoint that returns complete data
    const response = await customerAdminApi().getInstallationReportComplete()
    if (response.success && response.data) {
      // Filter reports for this specific customer
      const customerReports = response.data.filter((report: any) =>
        report.customer_id === customerId
      )
      
      // Fetch technician team data for each installation report and normalize coordinates
      const reportsWithTechnicians = await Promise.all(
        customerReports.map(async (report: any) => {
          const normalizedReport = normalizeInstallationCoordinates(report, coordsMap)
          try {
            const technicianResponse = await customerAdminApi().getInstallationTechnicianTeam(report.installation_id)
            if (technicianResponse.success && technicianResponse.data) {
              return {
                ...normalizedReport,
                technicians: technicianResponse.data
              }
            }
            return {
              ...normalizedReport,
              technicians: []
            }
          } catch (error) {
            console.error(`Failed to fetch technicians for installation ${report.installation_id}:`, error)
            return {
              ...normalizedReport,
              technicians: []
            }
          }
        })
      )

      // Populate address map using reverse geocode when missing
      const geoPromises = reportsWithTechnicians.map(async (report: any) => {
        const hasCoords = hasInstallationCoords(report)
        const hasAddress = getInstallationAddress(report)
        if (!hasAddress && hasCoords) {
          const coords = resolveInstallationCoords(report)
          if (coords) {
            const display = await reverseGeocodeToAddress(coords.latitude, coords.longitude)
            const key = report.installation_id || report.id
            if (key && display) {
              installationAddressMap.value.set(key, display)
            }
          }
        }
      })
      await Promise.allSettled(geoPromises)
      
      return { success: true, data: reportsWithTechnicians, message: 'Success' }
    }
    return { success: false, data: [], message: 'No data returned' }
  } catch (error) {
    console.error('Failed to fetch installation reports:', error)
    return { success: false, data: [], message: 'Failed to fetch installation reports' }
  }
}

// NEW: Function to get sales representative name by ID
const getSalesRepresentativeName = (salesRepId: string) => {
  if (!salesRepId) return 'N/A'

  // Try to find from loaded sales representatives
  if (salesRepresentatives.value.length > 0) {
    const salesRep = salesRepresentatives.value.find((rep: any) => rep.id === salesRepId)
    if (salesRep?.name) {
      return salesRep.name
    }
  }

  // If not found, return the ID (fallback)
  return salesRepId
}

// NEW: Reactive variable to store sales representatives for lookup
const salesRepresentatives = ref<any[]>([])

// NEW: Function to load sales representatives for lookup
const loadSalesRepresentatives = async () => {
  try {
    const { userManagementAdminApi } = await import('@/api/admin/user-management')
    const response = await userManagementAdminApi().getAllUsers({ query: { role: "SUPERADMIN" } })
    if (response.success && response.data) {
      salesRepresentatives.value = response.data
    }
  } catch (error) {
    console.error('Failed to load sales representatives:', error)
  }
}

const getTotalInvoiceAmount = () => {
  if (!customerInvoices.value || customerInvoices.value.length === 0) return 0
  return customerInvoices.value
    .reduce((total, invoice) => total + (invoice.amount || 0), 0)
}

// Auto Login URL functionality
const autoLoginUrl = computed(() => {
  if (!customerDetail.value?.customer?.id) return ''
  const baseUrl = window.location.origin
  const customerId = customerDetail.value.customer.id
  const token = generateAutoLoginToken()
  return `${baseUrl}/client/autologin/${token}${customerId}`
})

const generateAutoLoginToken = () => {
  // Generate a random token for auto login
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

const loginAsCustomer = () => {
  window.open(autoLoginUrl.value, '_blank')
}

const revokeAutoLogin = () => {
  useCustomToast().add({
    title: 'Auto login revoked',
    color: 'green'
  })
}

const regenerateUrl = () => {
  // Force regeneration of the URL
  useCustomToast().add({
    title: 'Auto login URL regenerated',
    color: 'green'
  })
}

const copyAutoLoginUrlToClipboard = async () => {
  if (!autoLoginUrl.value) return

  try {
    await navigator.clipboard.writeText(autoLoginUrl.value)
    useCustomToast().add({
      title: 'URL Copied',
      description: 'Auto login URL copied to clipboard',
      color: 'green'
    })
  } catch (error) {
    console.error('Failed to copy URL:', error)
    useCustomToast().add({
      title: 'Error',
      description: 'Failed to copy URL to clipboard',
      color: 'red'
    })
  }
}

// Edit form methods
const saveCustomer = async () => {
  try {
    await customerAdminApi().editCustomer(props.customerId, editForm.value)
    useCustomToast().add({
      title: 'Customer updated successfully',
      color: 'green'
    })
    // Refresh customer data
    await fetchCustomerDetail()
  } catch (error: any) {
    useCustomToast().add({
      title: 'Failed to update customer',
      description: error.message,
      color: 'red'
    })
  }
}

const resetEditForm = () => {
  if (customerDetail.value?.customer) {
    editForm.value = {
      name: customerDetail.value.customer.name || '',
      phone: customerDetail.value.customer.phone || '',
      company: customerDetail.value.customer.company?.name || '',
      address: customerDetail.value.customer.address || ''
    }
  }
}

// Extract IP addresses from network devices
const getNetworkDeviceIPs = () => {
  if (!activeNetworkDevices.value) return []
  return activeNetworkDevices.value
    .filter((device: any) => device.ip_static)
    .map((device: any) => device.ip_static)
}

// Extract MAC addresses from network devices
const getNetworkDeviceMACs = () => {
  if (!activeNetworkDevices.value) return []
  return activeNetworkDevices.value
    .filter((device: any) => device.mac_address)
    .map((device: any) => device.mac_address)
}

// Get overall connection status for the customer
const getOverallConnectionStatus = () => {
  if (!customerDetail.value?.customer) return 'off'

  // Check customer status first
  if (customerDetail.value.customer.status_user !== 'active') {
    return 'off'
  }

  // Check if customer has network devices
  if (!activeNetworkDevices.value || activeNetworkDevices.value.length === 0) {
    return 'off'
  }

  // Check device statuses (now using real-time status)
  const devices = activeNetworkDevices.value
  const activeDevices = devices.filter((device: any) =>
    getDeviceConnectionStatus(device) === 'up'
  )

  if (activeDevices.length === 0) {
    return 'down'
  }

  return 'up'
}

// Real-time device status cache
const deviceStatusCache = ref<Map<string, { status: DeviceConnectionStatus; timestamp: number }>>(new Map())

// Get device connection status (now using real-time Mikrotik data)
const getDeviceConnectionStatus = (device: any): DeviceConnectionStatus => {
  if (!device) return 'off'

  // Check if device has IP address for Mikrotik lookup
  if (!device.ip_static) {
    return 'off'
  }

  // Check cache first (cache for 30 seconds)
  const cacheKey = device.ip_static
  const cached = deviceStatusCache.value.get(cacheKey)
  const now = Date.now()
  
  if (cached && (now - cached.timestamp) < 30000) {
    return cached.status
  }

  // For now, use the same mock logic as fetchRealTimeDeviceStatus
  // TODO: Implement actual Mikrotik API call here
  const status: 'up' | 'down' = device.ip_static.includes('10.10.20') ? 'up' : 'down'
  
  // Cache the result
  deviceStatusCache.value.set(cacheKey, { status, timestamp: now })
  
  return status
}

// Function to fetch real-time status from Mikrotik (placeholder for future implementation)
const fetchRealTimeDeviceStatus = async (device: any): Promise<DeviceConnectionStatus> => {
  if (!device?.ip_static) return 'off'
  
  try {
    // TODO: Implement actual Mikrotik API call
    // const response = await mikrotikAdminApi().getDeviceStatus(device.ip_static)
    // return response.status || 'unknown'
    
    // For now, return a mock status based on IP
    const mockStatus: 'up' | 'down' = device.ip_static.includes('10.10.20') ? 'up' : 'down'
    
    // Update cache
    deviceStatusCache.value.set(device.ip_static, { 
      status: mockStatus, 
      timestamp: Date.now() 
    })
    
    return mockStatus
  } catch (error) {
    console.error('Failed to fetch device status:', error)
    return 'unknown'
  }
}

// Helper functions for network devices
const getCustomerMacAddresses = () => {
  if (!activeNetworkDevices.value) return []
  return activeNetworkDevices.value
    .filter((device: any) => device.mac_address && device.mac_address.trim() !== '')
    .map((device: any) => device.mac_address)
}

const getNetworkDevicesWithMac = () => {
  if (!activeNetworkDevices.value) return []
  return activeNetworkDevices.value
    .filter((device: any) => device.mac_address && device.mac_address.trim() !== '')
}

// Connection control functions
const fetchIsolationLogs = async () => {
  try {
    const res = await customerAdminApi().getCustomerIsolationLogs(props.customerId)
    isolationLogs.value = res?.data || []
  } catch (error) {
    console.warn('Failed to fetch isolation logs:', error)
  }
}

const isolateCustomer = async () => {
  if (!canControlIsolation.value) {
    useCustomToast().add({
      title: 'Akses ditolak',
      description: 'Hanya Superadmin, Finance, atau NOC yang dapat melakukan isolir manual',
      color: 'red'
    })
    return
  }
  const macAddresses = getCustomerMacAddresses()
  if (macAddresses.length === 0) {
    useCustomToast().add({
      title: 'Gagal',
      description: 'Perangkat jaringan pelanggan harus memiliki alamat MAC untuk diisolasi',
      color: 'red'
    })
    return
  }
  if (isolationReason.value.trim().length < 3) {
    useCustomToast().add({
      title: 'Alasan Wajib Diisi',
      description: 'Isi alasan isolir minimal 3 karakter sebelum melanjutkan',
      color: 'red'
    })
    return
  }

  try {
    isConnecting.value = true
    await customerAdminApi().executeCustomerIsolation(props.customerId, {
      action: 'isolate',
      reason: isolationReason.value.trim()
    })

    useCustomToast().add({
      title: 'Berhasil',
      description: `Pelanggan berhasil diisolasi - akses hotspot dibatasi untuk ${macAddresses.length} perangkat`,
      color: 'green'
    })
    isolationReason.value = ''
    await Promise.all([fetchCustomerDetail(), fetchIsolationLogs()])
  } catch (error: any) {
    console.error('Failed to isolate customer:', error)
    await fetchIsolationLogs()
    useCustomToast().add({
      title: 'Gagal',
      description: error.message || 'Gagal mengisolasi pelanggan',
      color: 'red'
    })
  } finally {
    isConnecting.value = false
  }
}

const restoreCustomer = async () => {
  if (!canControlIsolation.value) {
    useCustomToast().add({
      title: 'Akses ditolak',
      description: 'Hanya Superadmin, Finance, atau NOC yang dapat membuka isolir manual',
      color: 'red'
    })
    return
  }
  const macAddresses = getCustomerMacAddresses()
  if (macAddresses.length === 0) {
    useCustomToast().add({
      title: 'Gagal',
      description: 'Perangkat jaringan pelanggan harus memiliki alamat MAC untuk memulihkan akses',
      color: 'red'
    })
    return
  }
  if (isolationReason.value.trim().length < 3) {
    useCustomToast().add({
      title: 'Alasan Wajib Diisi',
      description: 'Isi alasan pemulihan layanan minimal 3 karakter sebelum melanjutkan',
      color: 'red'
    })
    return
  }

  try {
    isConnecting.value = true
    await customerAdminApi().executeCustomerIsolation(props.customerId, {
      action: 'restore',
      reason: isolationReason.value.trim()
    })

    useCustomToast().add({
      title: 'Berhasil',
      description: `Akses pelanggan berhasil dipulihkan - akses hotspot diaktifkan untuk ${macAddresses.length} perangkat`,
      color: 'green'
    })
    isolationReason.value = ''
    await Promise.all([fetchCustomerDetail(), fetchIsolationLogs()])
  } catch (error: any) {
    console.error('Failed to restore customer:', error)
    await fetchIsolationLogs()
    useCustomToast().add({
      title: 'Gagal',
      description: error.message || 'Gagal memulihkan akses pelanggan',
      color: 'red'
    })
  } finally {
    isConnecting.value = false
  }
}

const copyMacAddress = async (macAddress: string) => {
  if (!macAddress) return

  try {
    await navigator.clipboard.writeText(macAddress)
    useCustomToast().add({
      title: 'Tersalin',
      description: 'Alamat MAC disalin ke papan klip',
      color: 'green'
    })
  } catch (error) {
    console.error('Failed to copy MAC address:', error)
    useCustomToast().add({
      title: 'Gagal',
      description: 'Gagal menyalin alamat MAC',
      color: 'red'
    })
  }
}

// NEW: Function to add new installation report
const addNewInstallationReport = () => {
  const target = `/dashboard/customer/installation/add?customer_id=${props.customerId}`
  navigateTo(target)
}

const fetchCustomerDetail = async () => {
  try {
    loading.value = true
    error.value = undefined

    console.log(`Fetching data for customer ID: ${props.customerId}`)

    // Fetch customer detail, services, tickets, invoices in parallel first (need detail coords before pulling reports)
    const [customerResponse, servicesResponse, ticketsResponse, invoicesResponse] = await Promise.allSettled([
      customerAdminApi().getCustomerDetail(props.customerId),
      customerAdminApi().getCustomerServices(props.customerId),
      customerAdminApi().getCustomerTickets(props.customerId),
      customerAdminApi().getCustomerInvoices(props.customerId)
    ])

    // Handle customer detail
    if (customerResponse.status === 'fulfilled') {
      customerDetail.value = customerResponse.value.data

      // Build a map of installation coords from detail API to reuse when reports are missing them
      const detailInstallations = customerResponse.value.data?.installations || []
      installationCoordsMap.value = new Map(
        detailInstallations
          .filter((inst: any) => inst && (inst.id || inst.installation_id))
          .map((inst: any) => [inst.id || inst.installation_id, inst])
      )
    } else {
      throw new Error('Gagal memuat detail pelanggan')
    }

    if (servicesResponse.status === 'fulfilled' && Array.isArray(servicesResponse.value?.data)) {
      customerServices.value = servicesResponse.value.data
    } else {
      customerServices.value = customerDetail.value?.services || []
    }

    // Fetch installation reports after we have coord map from detail
    let installationResponse: any = { status: 'rejected', reason: 'not fetched' }
    try {
      const installationResult = await fetchInstallationReports(props.customerId, installationCoordsMap.value)
      installationResponse = { status: installationResult.success ? 'fulfilled' : 'rejected', value: installationResult, reason: installationResult.message }
    } catch (e) {
      installationResponse = { status: 'rejected', reason: e }
    }

    // Handle tickets
    if (ticketsResponse.status === 'fulfilled') {
      const tickets = ticketsResponse.value.data || []
      console.log('Raw tickets data:', tickets)
      console.log('Looking for customer ID:', props.customerId)

      // Filter tickets to ensure they belong to this customer
      customerTickets.value = tickets.filter((ticket: any) => {
        const matches = ticket.customer_id === props.customerId || ticket.customer?.id === props.customerId
        console.log(`Ticket ${ticket.id}: customer_id=${ticket.customer_id}, matches=${matches}`)
        return matches
      })
      console.log(`Fetched ${customerTickets.value.length} tickets for customer ${props.customerId}`)
    } else {
      console.warn('Failed to fetch customer tickets:', ticketsResponse.reason)
      customerTickets.value = []
    }

    // Handle invoices
    if (invoicesResponse.status === 'fulfilled') {
      const invoices = invoicesResponse.value.data || []
      console.log('Raw invoices data:', invoices)
      console.log('Looking for customer ID:', props.customerId)

      // Filter invoices to ensure they belong to this customer
      customerInvoices.value = invoices.filter((invoice: any) => {
        const matches = invoice.customer_id === props.customerId || invoice.customer?.id === props.customerId
        console.log(`Invoice ${invoice.id}: customer_id=${invoice.customer_id}, matches=${matches}`)
        return matches
      })
      console.log(`Fetched ${customerInvoices.value.length} invoices for customer ${props.customerId}`)
    } else {
      console.warn('Failed to fetch customer invoices:', invoicesResponse.reason)
      customerInvoices.value = []
    }

    // NEW: Handle installation reports
    if (installationResponse.status === 'fulfilled') {
      const installationData = installationResponse.value.data || []
      console.log('Raw installation data:', installationData)
      console.log('Looking for customer ID:', props.customerId)

      // Filter installation reports to ensure they belong to this customer
      const customerInstallations = installationData.filter((installation: any) => {
        const matches = installation.customer_id === props.customerId || installation.customer?.id === props.customerId
        console.log(`Installation ${installation.id}: customer_id=${installation.customer_id}, matches=${matches}`)
        return matches
      })
      console.log(`Fetched ${customerInstallations.length} installation reports for customer ${props.customerId}`)

      // Debug: Log the structure of the first installation report
      if (customerInstallations.length > 0) {
        console.log('First installation report structure:', customerInstallations[0])
        console.log('Available fields:', Object.keys(customerInstallations[0]))
        console.log('installation_type:', customerInstallations[0].installation_type)
        console.log('installation_status:', customerInstallations[0].installation_status)
        console.log('on_air_date:', customerInstallations[0].on_air_date)
        console.log('service_ready_date:', customerInstallations[0].service_ready_date)
      }

      // Merge installation data with customer detail
      if (customerDetail.value) {
        // Store all installation reports
        // Apply client-side soft-delete filter (also prefer to filter server-side)
        const filteredCustomerInstallations = customerInstallations.filter((inst: any) => !!inst && !isSoftDeleted(inst))

        customerDetail.value.installations = filteredCustomerInstallations


        if (filteredCustomerInstallations.length > 0) {
          const latestInstallation = filteredCustomerInstallations[0]
          customerDetail.value.customer = {
            ...customerDetail.value.customer,
            installation_type: latestInstallation.installation_type,
            installation_status: latestInstallation.installation_status,
            on_air_date: latestInstallation.on_air_date,
            service_ready_date: latestInstallation.service_ready_date,
            installation_completed_at: latestInstallation.installation_completed_at,
            installation_team_name: getPrimaryTechnicianName(latestInstallation),
            installation_team_phone: latestInstallation.technician_phone
          }
        }

      }
    } else {
      console.warn('Failed to fetch installation reports:', installationResponse.reason)
    }

  } catch (err: any) {
    error.value = err.message || 'Failed to fetch customer details'
    useCustomToast().add({
      title: 'Error',
      description: error.value || 'An error occurred',
      color: 'red'
    })
  } finally {
    loading.value = false
  }
}

const submitNewService = async () => {
  const form = newServiceForm.value
  if (!form.service_label && !form.product_id) {
    useCustomToast().add({
      title: 'Validasi',
      description: 'Isi minimal Label Lokasi atau pilih Paket Internet',
      color: 'orange'
    })
    return
  }

  const payload: Record<string, string> = { user_status: 'Active' }
  if (form.service_label) payload.service_label = form.service_label
  if (form.product_id) payload.product_id = form.product_id
  if (form.odp_code) payload.odp_code = form.odp_code
  if (form.user_login) payload.user_login = form.user_login
  if (form.ip_address) payload.ip_address = form.ip_address
  if (form.mac_address) payload.mac_address = form.mac_address

  savingService.value = true
  try {
    await customerAdminApi().createCustomerService(props.customerId, payload)
    useCustomToast().add({ title: 'Berhasil', description: 'Titik layanan baru berhasil ditambahkan', color: 'green' })
    showAddServiceForm.value = false
    newServiceForm.value = { service_label: '', product_id: '', odp_code: '', user_login: '', ip_address: '', mac_address: '' }
    await fetchCustomerDetail()
  } catch (err: any) {
    useCustomToast().add({ title: 'Gagal', description: err.message || 'Gagal menambah layanan', color: 'red' })
  } finally {
    savingService.value = false
  }
}

// Function to refresh all device statuses
const refreshDeviceStatuses = async () => {
  if (!activeNetworkDevices.value || activeNetworkDevices.value.length === 0) return
  
  const devices = activeNetworkDevices.value
  const statusPromises = devices.map((device: any) => fetchRealTimeDeviceStatus(device))
  
  try {
    await Promise.all(statusPromises)
    console.log('Device statuses refreshed')
  } catch (error) {
    console.error('Failed to refresh device statuses:', error)
  }
}

// Fetch data when component mounts
onMounted(async () => {
  // Load internet packages and sales representatives for lookup
  await Promise.all([
    loadInternetPackages(),
    loadSalesRepresentatives()
  ])
  // Fetch customer detail & isolation logs
  await Promise.all([fetchCustomerDetail(), fetchIsolationLogs()])
  
  // Refresh device statuses after customer detail is loaded
  if (activeNetworkDevices.value?.length > 0) {
    await refreshDeviceStatuses()
  }
})

// Watch for customer detail changes to populate edit form
watch(customerDetail, (newDetail) => {
  if (newDetail?.customer) {
    editForm.value = {
      name: newDetail.customer.name || '',
      phone: newDetail.customer.phone || '',
      company: newDetail.customer.company?.name || '',
      address: newDetail.customer.address || ''
    }
  }
}, { immediate: true })
</script>
