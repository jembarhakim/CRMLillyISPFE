<template>
  <div class="customer-map h-[600px] w-full relative flex overflow-hidden bg-gray-50 flex-col md:flex-row rounded-lg border border-gray-200 mt-6 shadow-sm">

    <!-- Sidebar List -->
    <div 
      :class="[
        'customer-map-sidebar transition-all duration-300 ease-in-out bg-[#f6e5e7] border-r border-[#e8c9cc] flex flex-col z-20 absolute md:relative h-full w-full md:w-80 shadow-lg md:shadow-none text-gray-900',
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      ]"
    >
      <div class="bg-gradient-to-r from-[#f0cdd0] to-[#f9e9ea] p-4 border-b border-[#e8c9cc] flex items-center justify-between">
        <h2 class="font-semibold text-lg text-gray-900 flex items-center gap-2">
          <LucideIcon name="Map" :size="20" class="text-[#A93133]" />
          Lokasi Pelanggan
        </h2>
        <UButton 
          icon="i-heroicons-x-mark" 
          color="gray" 
          variant="ghost" 
          class="md:hidden" 
          @click="isSidebarOpen = false" 
        />
      </div>

      <!-- Filters in sidebar for mobile -->
      <div class="bg-[#f2dfe1] p-4 flex flex-col gap-3 border-b border-[#e8c9cc] shrink-0">
        <UInput
          v-model="searchQuery"
          placeholder="Cari nama, telepon, atau alamat..."
          class="w-full"
          :loading="isLoading"
        />
        
        <USelectMenu
          v-model="selectedArea"
          :options="areaOptions"
          placeholder="Saring berdasarkan area"
          value-attribute="value"
          option-attribute="label"
          :select-class="lightSelectClass"
          :ui-menu="lightSelectMenuUi"
          class="w-full"
        />

        <USelectMenu
          v-model="selectedType"
          :options="typeOptions"
          placeholder="Saring berdasarkan jenis pelanggan"
          value-attribute="value"
          option-attribute="label"
          :select-class="lightSelectClass"
          :ui-menu="lightSelectMenuUi"
          class="w-full"
        />

        <USelectMenu
          v-model="selectedSite"
          :options="siteOptions"
          placeholder="Filter by Site"
          value-attribute="value"
          option-attribute="label"
          :select-class="lightSelectClass"
          :ui-menu="lightSelectMenuUi"
          class="w-full"
        />

        <select
          v-model="selectedDudeMap"
          class="w-full rounded-md border border-[#e8c9cc] bg-[#faeff0] px-2.5 py-1.5 text-xs font-medium text-gray-800"
          @change="dudeListLimit = 50"
        >
          <option value="all">Semua Map The Dude ({{ dudeDevices.length }})</option>
          <option v-for="m in dudeMapOptions" :key="m.name" :value="m.name">
            Map: {{ m.name }} ({{ m.count }})
          </option>
          <option v-if="unmappedDudeCount > 0" value="__unmapped__">
            Belum Punya Map ({{ unmappedDudeCount }})
          </option>
        </select>
      </div>

      <div class="flex-1 overflow-y-auto bg-[#faeff0] p-2">
        <div v-if="isLoading" class="space-y-3 p-2">
          <div v-for="i in 5" :key="i" class="h-16 w-full rounded-lg bg-gray-200 animate-pulse" />
        </div>
        <div v-else-if="filteredCustomers.length === 0" class="text-center p-6 text-gray-500">
          <LucideIcon name="search-x" :size="32" class="mx-auto mb-2 opacity-50" />
          <p>Pelanggan tidak ditemukan</p>
        </div>
        <div v-else class="space-y-2">
          <div 
            v-for="customer in filteredCustomers" 
            :key="customer.id"
            class="rounded-lg border border-gray-200 bg-white p-3 shadow-sm hover:border-[#d9a1a3] hover:bg-[#fffafa] cursor-pointer transition-colors"
            @click="focusCustomer(customer)"
          >
            <div class="flex justify-between items-start mb-1">
              <span class="font-medium text-sm text-gray-900 line-clamp-1">{{ customer.name }}</span>
              <UBadge :color="getTypeColor(customer)" size="xs" variant="subtle">
                {{ getTypeName(customer) }}
              </UBadge>
            </div>
            <p class="text-xs text-gray-600 flex items-center gap-1 mb-1 line-clamp-1">
              <LucideIcon name="map-pin" :size="12" />
              {{ customer.area?.name_subdistrict || customer.area?.name_city || 'Area tidak diketahui' }}
            </p>
            <p v-if="!hasValidCoordinates(customer)" class="text-xs text-red-500 flex items-center gap-1 mt-1">
              <LucideIcon name="alert-triangle" :size="12" />
              Koordinat belum tersedia
            </p>
          </div>
        </div>

        <div class="mt-5 border-t border-gray-200 pt-4">
          <div class="flex items-center justify-between px-2 mb-2">
            <h3 class="font-semibold text-sm text-gray-900">Router The Dude</h3>
            <UBadge color="blue" size="xs">{{ filteredDudeDevices.length }}</UBadge>
          </div>
          <p v-if="!isLoading && filteredDudeDevices.length === 0" class="px-2 py-3 text-xs text-gray-500">
            Router akan muncul setelah The Dude mengirim notifikasi status ke backend.
          </p>
          <button
            v-for="device in visibleSidebarDudeDevices"
            :key="device.id"
            type="button"
            class="w-full text-left p-3 mb-2 rounded-lg border border-gray-200 bg-white text-gray-900 shadow-sm hover:border-[#d9a1a3] hover:bg-[#fffafa] transition-colors"
            @click="editDudeDevice(device)"
          >
            <span class="flex items-center justify-between gap-2">
              <span class="font-medium text-sm line-clamp-1">{{ device.display_name || device.device_name }}</span>
              <UBadge :color="getDudeStatusColor(device)" size="xs">
                {{ formatStatusLabel(getDudeStatus(device)) }}
              </UBadge>
            </span>
            <span class="block mt-1 text-xs text-gray-500">{{ device.ip_address }}</span>
            <span class="block mt-1 text-xs" :class="hasDudeCoordinates(device) ? 'text-gray-500' : 'text-amber-600'">
              {{ device.address || (hasDudeCoordinates(device) ? 'Alamat belum diisi' : 'Lokasi belum ditentukan — klik untuk mengatur') }}
            </span>
          </button>
          <button
            v-if="filteredDudeDevices.length > visibleSidebarDudeDevices.length"
            type="button"
            class="w-full rounded-lg border border-[#d9a1a3] bg-white py-2 text-xs font-semibold text-[#A93133] hover:bg-[#fff5f5]"
            @click="dudeListLimit += 50"
          >
            Tampilkan 50 lagi ({{ visibleSidebarDudeDevices.length }} / {{ filteredDudeDevices.length }})
          </button>
        </div>
      </div>
    </div>

    <!-- Map Container -->
    <div class="flex-1 relative h-full w-full z-10">
      <div
        class="absolute top-4 right-4 z-[1100] rounded-lg border px-3 py-2 shadow-md backdrop-blur-sm"
        :class="isSocketConnected
          ? 'border-green-200 bg-green-50'
          : 'border-red-200 bg-red-50'"
      >
        <div class="flex items-center gap-2 text-sm font-bold text-gray-900">
          <span
            class="h-3 w-3 shrink-0 rounded-full ring-4 ring-white"
            :class="isSocketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'"
          />
          <span>
            {{ isSocketConnected ? 'PEMANTAUAN LANGSUNG' : 'MENGHUBUNGKAN KEMBALI...' }}
          </span>
        </div>
        <p v-if="socketError" class="mt-1 max-w-52 text-red-600">{{ socketError }}</p>
      </div>
      <div v-if="isPickingDudeLocation" class="absolute top-16 right-4 z-[1100] rounded-lg bg-blue-700 px-3 py-2 shadow-md text-xs text-white">
        Klik peta untuk menentukan lokasi router
        <button class="ml-2 underline" @click="isPickingDudeLocation = false; isDudeEditorOpen = true">Batal</button>
      </div>
      <div class="absolute bottom-5 left-3 z-[1100] rounded-lg border border-gray-200 bg-white/95 px-3 py-2 shadow-md backdrop-blur-sm">
        <div class="mb-2 border-b border-gray-200 pb-2">
          <p class="mb-1 text-xs font-semibold text-gray-700">Tampilan Peta</p>
          <div class="flex gap-1" role="group" aria-label="Pilih tampilan peta">
            <button
              type="button"
              :aria-pressed="mapBaseLayer === 'streets'"
              class="rounded px-2 py-1 text-xs font-medium transition-colors"
              :class="mapBaseLayer === 'streets' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'"
              @click="mapBaseLayer = 'streets'"
            >
              Jalan
            </button>
            <button
              type="button"
              :aria-pressed="mapBaseLayer === 'satellite'"
              class="rounded px-2 py-1 text-xs font-medium transition-colors"
              :class="mapBaseLayer === 'satellite' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'"
              @click="mapBaseLayer = 'satellite'"
            >
              Satelit
            </button>
          </div>
        </div>
        <label class="flex cursor-pointer items-center gap-2 py-1 text-xs font-medium text-gray-700">
          <input v-model="showCustomers" type="checkbox" class="rounded border-gray-300 text-blue-600" />
          Tampilkan Pelanggan
        </label>
        <label class="flex cursor-pointer items-center gap-2 py-1 text-xs font-medium text-gray-700">
          <input v-model="showTopologyNodes" type="checkbox" class="rounded border-gray-300 text-blue-600" />
          Tampilkan ODP / ODC
        </label>
        <label class="flex cursor-pointer items-center gap-2 py-1 text-xs font-medium text-gray-700">
          <input v-model="showCableRoutes" type="checkbox" class="rounded border-gray-300 text-blue-600" />
          Tampilkan Jalur Kabel FO
        </label>
        <label class="flex cursor-pointer items-center gap-2 py-1 text-xs font-medium text-gray-700">
          <input v-model="showOutages" type="checkbox" class="rounded border-gray-300 text-red-600" />
          Zona Insiden Massal
        </label>
        <label class="flex cursor-pointer items-center gap-2 py-1 text-xs font-medium text-gray-700">
          <input v-model="showActiveWOs" type="checkbox" class="rounded border-gray-300 text-amber-600" />
          WO Aktif ({{ woMarkers.length }})
        </label>
        <div class="mt-2 pt-2 border-t border-gray-200">
          <button
            type="button"
            class="w-full rounded px-2 py-1 text-xs font-semibold transition-colors"
            :class="isDrawingLink ? 'bg-red-600 text-white' : 'bg-indigo-600 text-white hover:bg-indigo-700'"
            @click="toggleDrawLinkMode"
          >
            {{ isDrawingLink ? `Mode Gambar FO (${drawnPoints.length} titik)` : '+ Gambar Jalur FO' }}
          </button>
          <div v-if="isDrawingLink" class="mt-1.5 flex gap-1">
            <button type="button" class="flex-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-50" :disabled="drawnPoints.length < 2" @click="isLinkModalOpen = true">Simpan</button>
            <button type="button" class="rounded bg-gray-200 px-2 py-1 text-[11px] font-semibold text-gray-700" @click="drawnPoints = []">Reset</button>
          </div>
        </div>
      </div>
      <ClientOnly>
        <LMap 
          ref="mapRef"
          :use-global-leaflet="false"
          :zoom="zoom"
          :center="center"
          class="h-full w-full z-0"
          @ready="onMapReady"
          @click="handleMapClick"
        >
          <LTileLayer
            v-if="mapBaseLayer === 'streets'"
            key="streets"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&amp;copy; <a href=&quot;https://www.openstreetmap.org/copyright&quot;>OpenStreetMap</a> contributors"
            layer-type="base"
            name="OpenStreetMap"
          />
          <LTileLayer
            v-else
            key="satellite"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution="Tiles &amp;copy; <a href=&quot;https://www.esri.com/&quot;>Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community"
            layer-type="base"
            name="Esri World Imagery"
          />

          <LPolyline
            v-for="route in visibleCableRoutes"
            :key="route.id"
            :lat-lngs="route.geometry"
            :color="getCableColor(route.cable_type)"
            :weight="getCableWeight(route.cable_type)"
            :opacity="0.9"
            :smooth-factor="1.5"
            :options="{ interactive: true, bubblingMouseEvents: false, pane: 'overlayPane' }"
          >
            <LPopup :options="{ maxWidth: 260, autoPan: true }" class="!z-[700]">
              <div class="text-sm">
                <p class="font-bold text-base mb-1">{{ route.name }}</p>
                <p class="m-0">Tipe Kabel: {{ formatCableType(route.cable_type) }}</p>
                <p class="m-0">{{ route.used_core || 0 }} / {{ route.total_core || 0 }} Core terpakai</p>
              </div>
            </LPopup>
          </LPolyline>

          <LMarker
            v-for="node in visibleTopologyNodes"
            :key="`node-${node.id}`"
            :lat-lng="[Number(node.latitude), Number(node.longitude)]"
            :icon="getTopologyNodeIcon(node)"
            :draggable="false"
          >
            <LPopup :options="{ maxWidth: 240 }">
              <div class="text-sm">
                <p class="font-bold text-base mb-1">{{ node.name }}</p>
                <p class="m-0">Tipe: {{ String(node.node_type || node.type || 'node').toUpperCase() }}</p>
                <p v-if="node.total_ports > 0" class="m-0">Kapasitas: {{ node.used_ports }}/{{ node.total_ports }} (Sisa {{ node.available_ports }})</p>
                <p class="m-0">Status: {{ node.status || 'active' }}</p>
              </div>
            </LPopup>
          </LMarker>

          <!-- In-progress FO cable drawing preview (NET-03) -->
          <LPolyline
            v-if="isDrawingLink && drawnPoints.length >= 2"
            :lat-lngs="drawnPoints"
            color="#9333ea"
            :weight="4"
            :opacity="0.9"
          />

          <!-- Red Mass Incident Outage Zones (NET-09) -->
          <LCircle
            v-for="outage in visibleOutages"
            :key="`outage-${outage.id}`"
            :lat-lng="[Number(outage.center_lat), Number(outage.center_lng)]"
            :radius="Number(outage.radius_meters || 400)"
            color="#dc2626"
            fill-color="#ef4444"
            :fill-opacity="0.22"
          >
            <LPopup :options="{ maxWidth: 260 }">
              <div class="text-sm">
                <p class="font-bold text-red-700 mb-1">Gangguan Massal: {{ outage.title }}</p>
                <p class="m-0">Terdampak: {{ outage.affected_count }} node/pelanggan</p>
                <p class="m-0">ETA: {{ outage.eta_at ? new Date(outage.eta_at).toLocaleString('id-ID') : 'Sedang diperkirakan' }}</p>
              </div>
            </LPopup>
          </LCircle>

          <!-- Active WO Markers (WO-10) -->
          <LMarker
            v-for="wo in visibleWOMarkers"
            :key="`wo-${wo.id}`"
            :lat-lng="[Number(wo.latitude), Number(wo.longitude)]"
            :icon="getWOMarkerIcon(wo)"
            :draggable="false"
          >
            <LPopup :options="{ maxWidth: 250 }">
              <div class="text-sm">
                <p class="font-bold text-base mb-1">WO #{{ wo.id }} - {{ wo.title }}</p>
                <p class="m-0">Pelanggan: {{ wo.customer_name }}</p>
                <p class="m-0">Stage: {{ wo.wo_stage }} ({{ wo.priority }})</p>
                <p class="m-0">Teknisi: {{ wo.technician_name || 'Belum ditugaskan' }}</p>
              </div>
            </LPopup>
          </LMarker>

          <!-- Markers -->
          <LMarker 
            v-for="marker in mapMarkers"
            v-if="showCustomers"
            :key="marker.ipAddress || marker.key"
            :ref="(leafletMarker: any) => setMarkerRef(marker.ipAddress || marker.key, leafletMarker)"
            :lat-lng="[parseFloat(marker.customer.latitude), parseFloat(marker.customer.longitude)]"
            :icon="getCustomIcon(marker)"
            :draggable="false"
            @click="activeCustomerId = marker.customer.id"
          >
            <LPopup :options="{ maxWidth: 300 }">
              <div class="p-1 min-w-[200px]">
                <div class="flex items-start justify-between mb-2">
                  <h3 class="font-bold text-base m-0 leading-tight text-gray-900">{{ marker.customer.name }}</h3>
                  <UBadge :color="getMarkerTypeColor(marker)" size="xs">{{ getMarkerTypeName(marker) }}</UBadge>
                </div>
                
                <div class="space-y-2 mt-3 text-sm text-gray-700">
                  <p class="flex items-start gap-2 m-0">
                    <span
                      class="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                      :class="getDeviceStatus(marker) === 'up' ? 'bg-green-500' : getDeviceStatus(marker) === 'down' ? 'bg-red-500' : getDeviceStatus(marker) === 'partially down' ? 'bg-orange-500' : 'bg-gray-400'"
                    />
                    <span>
                      {{ getDeviceLabel(marker) }} ·
                      {{ formatStatusLabel(getDeviceStatus(marker)) }}
                    </span>
                  </p>
                  <p v-if="marker.ipAddress" class="m-0">
                    <span class="font-medium">IP:</span> {{ marker.ipAddress }}
                  </p>
                  <p v-if="marker.customer.is_internet === 'yes'" class="flex items-center gap-2 m-0">
                    <span
                      class="h-2.5 w-2.5 shrink-0 rounded-full"
                      :class="getPppoeStatus(marker.customer) === 'online' ? 'bg-green-500' : getPppoeStatus(marker.customer) === 'offline' ? 'bg-red-500' : 'bg-gray-400'"
                    />
                    <span class="font-medium">PPPoE:</span>
                    {{ getPppoeStatus(marker.customer) === 'online' ? 'Online' : getPppoeStatus(marker.customer) === 'offline' ? 'Offline / unreachable' : 'Belum diaktivasi / isolir' }}
                  </p>
                  <p class="flex items-start gap-2 m-0">
                    <LucideIcon name="phone" :size="14" class="mt-0.5 shrink-0" />
                    <span>{{ marker.customer.phone || '-' }}</span>
                  </p>
                  <p class="flex items-start gap-2 m-0">
                    <LucideIcon name="map" :size="14" class="mt-0.5 shrink-0" />
                    <span class="leading-tight">{{ marker.customer.address || '-' }}</span>
                  </p>
                  <p class="flex items-start gap-2 m-0">
                    <LucideIcon name="compass" :size="14" class="mt-0.5 shrink-0" />
                    <span>{{ formatArea(marker.customer.area) }}</span>
                  </p>
                </div>

                <!-- ONT status from GenieACS: up/down + redaman -->
                <div v-if="getOntFor(marker.customer.id)" class="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 space-y-1.5 text-sm">
                  <p class="flex items-center gap-2 m-0">
                    <span class="font-medium">ONT:</span>
                    <span
                      class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                      :class="{
                        'bg-green-100 text-green-800': getOntColor(marker.customer.id) === 'green',
                        'bg-amber-100 text-amber-800': getOntColor(marker.customer.id) === 'amber',
                        'bg-red-100 text-red-800': getOntColor(marker.customer.id) === 'red',
                        'bg-gray-100 text-gray-800': getOntColor(marker.customer.id) === 'gray'
                      }"
                    >
                      {{ getOntOpticalLabel(marker.customer.id) }}
                    </span>
                    <span
                      class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
                      :class="getOntFor(marker.customer.id)?.is_online ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'"
                    >
                      {{ getOntOnlineLabel(marker.customer.id) }}
                    </span>
                  </p>
                  <p class="m-0">
                    <span class="font-medium">Redaman Rx:</span>
                    {{ formatDbm(getOntFor(marker.customer.id)?.rx_power) }}
                    <span class="text-gray-400">|</span>
                    <span class="font-medium">Tx:</span>
                    {{ formatDbm(getOntFor(marker.customer.id)?.tx_power) }}
                  </p>
                  <p class="m-0">
                    <span class="font-medium">MAC:</span>
                    {{ getOntFor(marker.customer.id)?.mac_address || '-' }}
                  </p>
                  <p class="m-0">
                    <span class="font-medium">Serial:</span>
                    {{ getOntFor(marker.customer.id)?.router_serial || getOntFor(marker.customer.id)?.serial_number || '-' }}
                  </p>
                  <p class="m-0">
                    <span class="font-medium">Perangkat:</span>
                    {{ [getOntFor(marker.customer.id)?.manufacturer, getOntFor(marker.customer.id)?.model_name].filter(Boolean).join(' ') || '-' }}
                  </p>
                </div>

                <div class="mt-4 flex gap-2">
                  <UButton 
                    size="xs" 
                    color="white" 
                    icon="i-heroicons-map"
                    variant="solid" 
                    class="flex-1 justify-center"
                    @click="openInGoogleMaps(marker.customer)"
                  >
                    Buka peta
                  </UButton>
                  <UButton 
                    size="xs" 
                    color="primary" 
                    icon="i-heroicons-eye"
                    variant="solid" 
                    class="flex-1 justify-center"
                    @click="viewDetail(marker.customer)"
                  >
                    Rincian
                  </UButton>
                </div>
              </div>
            </LPopup>
          </LMarker>

          <LMarker
            v-for="device in mappedDudeDevices"
            :key="`dude-${device.id}`"
            :lat-lng="[Number(device.latitude), Number(device.longitude)]"
            :icon="getDudeIcon(device)"
            :draggable="false"
            :ref="(leafletMarker: any) => setDudeMarkerRef(device.id, leafletMarker)"
            @click="editDudeDevice(device)"
          >
            <LPopup :options="{ maxWidth: 300 }">
              <div class="p-1 min-w-[200px]">
                <div class="flex items-start justify-between gap-2 mb-2">
                  <h3 class="font-bold text-base m-0 leading-tight text-gray-900">{{ device.display_name || device.device_name }}</h3>
                  <UBadge :color="getDudeStatusColor(device)" size="xs">
                    {{ formatStatusLabel(getDudeStatus(device)) }}
                  </UBadge>
                </div>
                <div class="space-y-2 mt-3 text-sm text-gray-700">
                  <p class="m-0"><span class="font-medium">IP:</span> {{ device.ip_address }}</p>
                  <p class="m-0"><span class="font-medium">Pengguna:</span> {{ device.user_name || 'Belum diisi' }}</p>
                  <p class="m-0"><span class="font-medium">Telepon:</span> {{ device.user_phone || '-' }}</p>
                  <p class="m-0"><span class="font-medium">Alamat:</span> {{ device.address || 'Belum diisi' }}</p>
                  <p v-if="device.notes" class="m-0"><span class="font-medium">Catatan:</span> {{ device.notes }}</p>
                </div>
                <button
                  type="button"
                  class="mt-3 w-full rounded bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                  @click.stop="editDudeDevice(device)"
                >
                  Ubah informasi dan lokasi
                </button>
              </div>
            </LPopup>
          </LMarker>

          <!-- Kontrol peta untuk perangkat seluler -->
          <LControl position="topleft" class="md:hidden !mt-4 !ml-4 border-none shadow-none bg-transparent">
            <UButton 
              icon="i-heroicons-bars-3" 
              color="white" 
              class="shadow-md"
              @click="isSidebarOpen = true" 
            />
          </LControl>
          
          <!-- Kontrol peta di kanan atas -->
          <LControl position="topright" class="!mt-16 !mr-4 border-none shadow-none bg-transparent">
            <div class="flex flex-col gap-2">
              <UButton
                color="primary"
                title="Tampilkan semua penanda"
                aria-label="Tampilkan semua penanda"
                class="map-control-button shadow-md"
                @click="fitBounds"
              >
                <template #leading>
                  <LucideIcon name="map" :size="20" class="map-control-icon" />
                </template>
              </UButton>
              <UButton
                color="primary"
                title="Lokasi saya"
                aria-label="Lokasi saya"
                class="map-control-button shadow-md"
                @click="goToMyLocation"
              >
                <template #leading>
                  <LucideIcon name="map-pin" :size="20" class="map-control-icon" />
                </template>
              </UButton>
            </div>
          </LControl>

          <!-- Ringkasan statistik peta -->
          <LControl position="bottomright" class="!mb-6 !mr-4 border-none shadow-none bg-transparent">
            <div class="map-stats-panel bg-white/95 p-3 rounded-xl shadow-lg border border-gray-200 text-xs sm:text-sm text-slate-900">
              <div class="font-semibold text-slate-900 mb-2 flex items-center gap-1.5 border-b border-gray-200 pb-1">
                <LucideIcon name="pie-chart" :size="14" />
                Ringkasan
              </div>
              <div class="grid grid-cols-2 gap-x-4 gap-y-1">
                <span class="text-slate-700">Total hasil saringan:</span>
                <span class="font-medium text-right">{{ filteredCustomers.length }}</span>
                
                <span class="text-slate-700">Tampil di peta:</span>
                <span class="font-medium text-right">{{ mapCustomers.length + mappedDudeDevices.length }}</span>
                
                <span class="text-slate-700">Router The Dude:</span>
                <span class="font-medium text-right">{{ dudeDevices.length }}</span>

                <span class="text-blue-700">Pelanggan internet:</span>
                <span class="font-medium text-right">{{ countByType('internet') }}</span>
                
                <span class="text-green-700">Pelanggan mitra:</span>
                <span class="font-medium text-right">{{ countByType('collaborator') }}</span>
                
                <span class="text-orange-700">Internet dan mitra:</span>
                <span class="font-medium text-right">{{ countByType('both') }}</span>
              </div>

              <!-- ONT optical status legend (GenieACS) -->
              <div class="mt-3 border-t border-gray-200 pt-3">
                <div class="mb-1 font-semibold text-slate-800">
                  Status Redaman ONT
                </div>
                <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block w-3 h-3 rounded-full" style="background-color:#22c55e"></span>
                    <span class="text-slate-700">Normal</span>
                  </span>
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block w-3 h-3 rounded-full" style="background-color:#f59e0b"></span>
                    <span class="text-slate-700">Warning</span>
                  </span>
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block w-3 h-3 rounded-full" style="background-color:#ef4444"></span>
                    <span class="text-slate-700">Critical</span>
                  </span>
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block w-3 h-3 rounded-full" style="background-color:#9ca3af"></span>
                    <span class="text-slate-700">Belum terdata / Offline</span>
                  </span>
                </div>
              </div>
            </div>
          </LControl>
        </LMap>
        
        <template #fallback>
          <div class="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
            <div class="flex flex-col items-center gap-4">
              <UIcon name="i-heroicons-arrow-path" class="w-8 h-8 animate-spin text-primary" />
              <p class="text-gray-500 font-medium">Memuat peta...</p>
            </div>
          </div>
        </template>
      </ClientOnly>
    </div>
  </div>

  <UModal v-model="isDudeEditorOpen">
    <div class="p-5">
      <div class="mb-4">
        <h2 class="text-lg font-semibold">{{ editingDudeDevice?.display_name || editingDudeDevice?.device_name }}</h2>
        <p class="text-sm text-gray-500">{{ editingDudeDevice?.ip_address }} · status {{ formatStatusLabel(getDudeStatus(editingDudeDevice || {})) }}</p>
      </div>
      <div class="space-y-3">
        <UFormGroup label="Nama tampilan website (opsional)">
          <UInput v-model="dudeForm.display_name" placeholder="Kosongkan untuk memakai nama dari The Dude" />
        </UFormGroup>
        <UFormGroup label="Nama pengguna / pemilik router">
          <UInput v-model="dudeForm.user_name" placeholder="Nama pengguna" />
        </UFormGroup>
        <UFormGroup label="Nomor telepon">
          <UInput v-model="dudeForm.user_phone" placeholder="08..." />
        </UFormGroup>
        <UFormGroup label="Alamat lokasi router">
          <UTextarea v-model="dudeForm.address" placeholder="Alamat lengkap atau patokan lokasi" :rows="2" />
        </UFormGroup>
        <UFormGroup label="Catatan">
          <UTextarea v-model="dudeForm.notes" placeholder="Informasi tambahan (opsional)" :rows="2" />
        </UFormGroup>
        <div class="rounded-md bg-gray-50 p-3 text-sm dark:bg-gray-800">
          <p class="font-medium">Koordinat lokasi</p>
          <p class="mt-1 text-gray-500">
            {{ dudeForm.latitude !== null && dudeForm.longitude !== null
              ? `${dudeForm.latitude.toFixed(6)}, ${dudeForm.longitude.toFixed(6)}`
              : 'Belum ditentukan' }}
          </p>
          <UButton class="mt-2" size="sm" color="primary" variant="soft" @click="startPickingDudeLocation">
            {{ dudeForm.latitude !== null ? 'Pilih ulang titik di peta' : 'Pilih titik di peta' }}
          </UButton>
        </div>
      </div>
      <div class="mt-5 flex justify-end gap-2">
        <UButton color="gray" variant="ghost" @click="isDudeEditorOpen = false">Batal</UButton>
        <UButton color="primary" :loading="isSavingDudeDetails" @click="saveDudeDetails">Simpan</UButton>
      </div>
    </div>
  </UModal>

  <!-- NET-03: Modal Simpan Jalur Kabel FO -->
  <UModal v-model="isLinkModalOpen">
    <div class="p-6 space-y-3">
      <h3 class="text-lg font-semibold text-gray-900">Simpan Jalur Kabel FO</h3>
      <p class="text-xs text-gray-500">Total titik digambar: {{ drawnPoints.length }} titik.</p>
      <div>
        <label class="block text-xs font-medium text-gray-700 mb-1">Nama Jalur Kabel</label>
        <UInput v-model="linkForm.name" placeholder="Feeder OLT-01 ke ODC-Turen" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Tipe Kabel</label>
          <select v-model="linkForm.link_type" class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm">
            <option value="backbone">Backbone (Merah)</option>
            <option value="distribution">Distribution (Biru)</option>
            <option value="dropcore">Dropcore (Hijau)</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1">Jumlah Core</label>
          <UInput v-model.number="linkForm.core_count" type="number" />
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <UButton color="gray" variant="ghost" @click="isLinkModalOpen = false">Batal</UButton>
        <UButton color="primary" :loading="isSavingLink" @click="saveDrawnLink">Simpan Jalur FO</UButton>
      </div>
    </div>
  </UModal>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRuntimeConfig } from '#imports'
import { customerAdminApi } from '@/api/admin/customer'
import { dudeDeviceAdminApi } from '@/api/admin/dude-device'
import { networkDeviceAdminApi } from '@/api/admin/network-device'
import { areaAdminApi } from '@/api/admin/area'
import { topologyAdminApi } from '@/api/admin/topology'
import { ticketsApi } from '@/api/tickets'
import { useNotification } from '@/composables/useNotification'
import { useNetworkSocket, type NetworkDeviceStatus } from '@/composables/useNetworkSocket'
import LucideIcon from '@/components/LucideIcon.vue'

const notification = useNotification()

// State
const mapRef = ref<any>(null)
const leaflet = ref<any>(null)
const isLoading = ref(true)
const isSidebarOpen = ref(false)
const customers = ref<any[]>([])
const networkDevices = ref<any[]>([])
const dudeDevices = ref<any[]>([])
const areas = ref<any[]>([])
const cableRoutes = ref<any[]>([])
const topologyNodes = ref<any[]>([])
const pppoeSessions = ref<any[]>([])
const showCustomers = ref(true)
const showTopologyNodes = ref(true)
const showCableRoutes = ref(true)
const showOutages = ref(true)
const showActiveWOs = ref(true)
const outageZones = ref<any[]>([])
const woMarkers = ref<any[]>([])
const isDrawingLink = ref(false)
const isLinkModalOpen = ref(false)
const isSavingLink = ref(false)
const drawnPoints = ref<[number, number][]>([])
const linkForm = ref({ name: '', link_type: 'distribution', core_count: 12 })
const mapBaseLayer = ref<'streets' | 'satellite'>('streets')

// ONT status map keyed by customer id.
const ontStatuses = ref<Map<string, any>>(new Map())
const DEFAULT_AREA_CENTER: [number, number] = [-8.1672231, 112.6918261]
const DEFAULT_AREA_NAMES = ['turen', 'talangsuko', 'talang suko', 'saggrahan', 'sagrahan', 'sunggrahan', 'sung sagrahan']
const zoom = ref(13)
const center = ref<[number, number]>(DEFAULT_AREA_CENTER)
const activeCustomerId = ref<string | null>(null)
const deviceStatuses = ref(new Map<string, { status: NetworkDeviceStatus; deviceName: string }>())
const markerRefs = new Map<string, any>()
const dudeMarkerRefs = new Map<string, any>()
const isDudeEditorOpen = ref(false)
const isPickingDudeLocation = ref(false)
const isSavingDudeDetails = ref(false)
const editingDudeDevice = ref<any | null>(null)
const dudeForm = ref({
  display_name: '',
  user_name: '',
  user_phone: '',
  address: '',
  notes: '',
  latitude: null as number | null,
  longitude: null as number | null
})
const runtimeConfig = useRuntimeConfig()
const { isConnected: isSocketConnected, error: socketError, latestUpdate, connect: connectSocket } =
  useNetworkSocket(runtimeConfig.public.NETWORK_WS_URL)

// Filters
const searchQuery = ref('')
const selectedArea = ref('')
const selectedType = ref('all')
const selectedSite = ref('all')
const selectedDudeMap = ref('all')
const dudeListLimit = ref(50)
const lightSelectClass = '!bg-[#faeff0] !text-gray-800 dark:!bg-[#faeff0] dark:!text-gray-800 !border-[#e8c9cc] dark:!border-[#e8c9cc]'
const lightSelectMenuUi = {
  base: 'relative focus:outline-none overflow-y-auto scroll-py-1 shadow-lg customer-map-select-options',
  background: '!bg-[#f6e2e4] dark:!bg-[#f6e2e4]',
  ring: 'ring-1 !ring-[#d9a1a3] dark:!ring-[#d9a1a3]',
  empty: 'text-sm !text-slate-500 dark:!text-slate-500 px-2 py-1.5',
  option: {
    color: '!text-slate-800 dark:!text-slate-800',
    active: '!bg-[#f0cdd0] !text-slate-900 dark:!bg-[#f0cdd0] dark:!text-slate-900',
    inactive: '!text-slate-800 dark:!text-slate-800',
    icon: {
      active: '!text-slate-700 dark:!text-slate-700',
      inactive: '!text-slate-400 dark:!text-slate-400'
    },
    selectedIcon: {
      base: 'h-5 w-5 !text-slate-700 dark:!text-slate-700 flex-shrink-0'
    }
  }
}

const typeOptions = [
  { label: 'Semua jenis', value: 'all' },
  { label: 'Internet saja', value: 'internet' },
  { label: 'Mitra saja', value: 'collaborator' },
  { label: 'Internet dan mitra', value: 'both' },
  { label: 'Belum diklasifikasikan', value: 'none' }
]

const areaOptions = computed(() => {
  const opts = [{ label: 'Semua area', value: '' }]
  const uniqueAreas = new Map()
  
  areas.value.forEach(area => {
    const label = area.name_subdistrict || area.name_city
    if (label && !uniqueAreas.has(label)) {
      uniqueAreas.set(label, true)
      opts.push({ label, value: area.id })
    }
  })
  
  return opts
})

const getSiteKey = (value: any): string => {
  const text = String(
    typeof value === 'object' && value !== null
      ? [
          value.name,
          value.company?.name,
          value.code_name,
          value.name_city,
          value.name_subdistrict,
          value.name_village
        ].filter(Boolean).join(' ')
      : value || ''
  )
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

  if (text.includes('bedjo')) return 'bedjo'
  if (text.includes('menara')) return 'menara'
  if (text.includes('lilly')) return 'lilly'
  return 'all'
}

const getCustomerSite = (customer: any): string => {
  const company = customer.company || { name: '' }
  const companyName = company.name || String(customer.company_name || '')
  const companySite = getSiteKey(companyName)
  if (companySite !== 'all') return companySite
  return getSiteKey(customer.area)
}

const getDudeSite = (device: any): string => {
  const text = [
    device.device_name,
    device.display_name,
    device.user_name,
    device.address,
    device.notes
  ].filter(Boolean).join(' ')
  return getSiteKey(text)
}

const siteOptions = computed(() => {
  const countSite = (site: string) =>
    customers.value.filter((customer) => {
      if (site === 'all') return true
      return getCustomerSite(customer) === site
    }).length

  return [
    { label: 'All Site', value: 'all', count: countSite('all') },
    { label: 'Site 1 - Lilly', value: 'lilly', count: countSite('lilly') },
    { label: 'Site 2 - Menara', value: 'menara', count: countSite('menara') },
    { label: 'Site 3 - Bedjo', value: 'bedjo', count: countSite('bedjo') }
  ]
})

// Data fetching
const fetchData = async () => {
  isLoading.value = true
  try {
    const [customerRes, deviceRes, areaRes, dudeDeviceRes] = await Promise.allSettled([
      customerAdminApi().getAllCustomers(),
      networkDeviceAdminApi().getAllNetworkDevices(),
      areaAdminApi().getAllAreas(),
      dudeDeviceAdminApi().getAll()
    ] as const)

    if (customerRes.status === 'rejected') {
      throw new Error(`Pelanggan: ${getLoadErrorMessage(customerRes.reason)}`)
    }
    if (!Array.isArray(customerRes.value?.data)) {
      throw new Error('Respons data pelanggan tidak valid.')
    }
    customers.value = customerRes.value.data

    const optionalFailures: string[] = []
    const optionalData = (result: PromiseSettledResult<any>, label: string): any[] => {
      if (result.status === 'fulfilled' && Array.isArray(result.value?.data)) {
        return result.value.data
      }

      const error = result.status === 'rejected'
        ? getLoadErrorMessage(result.reason)
        : 'format respons tidak valid'
      const message = `${label}: ${error}`
      optionalFailures.push(message)
      console.error(`Failed to load map ${label}:`, result.status === 'rejected' ? result.reason : result.value)
      return []
    }

    networkDevices.value = optionalData(deviceRes, 'perangkat jaringan')
    areas.value = optionalData(areaRes, 'area')
    dudeDevices.value = optionalData(dudeDeviceRes, 'router The Dude')

    cableRoutes.value = []
    topologyNodes.value = []
    outageZones.value = []
    woMarkers.value = []
    pppoeSessions.value = []
    ontStatuses.value = new Map()

    try {
      const [overlayRes, woRes] = await Promise.all([
        topologyAdminApi().getMapOverlay(),
        ticketsApi().getMapMarkers(),
      ])
      const ov = overlayRes?.data || {}
      topologyNodes.value = Array.isArray(ov.nodes) ? ov.nodes : []
      cableRoutes.value = Array.isArray(ov.links)
        ? ov.links.map((l: any) => ({
            ...l,
            cable_type: l.link_type,
            total_core: l.core_count,
            used_core: 0,
            geometry: l.coordinates || [],
          }))
        : []
      outageZones.value = Array.isArray(ov.outages) ? ov.outages : []
      woMarkers.value = Array.isArray((woRes as any)?.data) ? (woRes as any).data : []
    } catch {
      // keep map functional if overlay fails
    }

    if (optionalFailures.length > 0) {
      notification.error('Sebagian data peta gagal dimuat', optionalFailures.join('; '))
    }

    // Default map view: Turen, Talangsuko, and Saggrahan.
    setTimeout(() => {
      fitDefaultAreas()
    }, 500)
  } catch (error) {
    const message = getLoadErrorMessage(error)
    notification.error('Gagal memuat data peta', message)
    console.error('Failed to load customer map:', error)
  } finally {
    isLoading.value = false
  }
}

function getLoadErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Terjadi kesalahan yang tidak diketahui.'
}

// ============================================================================
// ONT (GenieACS) helpers — status up/down & redaman
// ============================================================================

/** Get ONT status entry for a customer */
const getOntFor = (customerId: any) => {
  if (customerId === undefined || customerId === null) return null
  return ontStatuses.value.get(String(customerId)) || null
}

/** Optical status colour token: normal | warning | critical | unknown | no_ont */
const getOntOpticalStatus = (customerId: any): string => {
  const ont = getOntFor(customerId)
  if (!ont) return 'no_ont'
  return ont.optical_status || 'unknown'
}

/** Human label for the optical status */
const getOntOpticalLabel = (customerId: any): string => {
  const status = getOntOpticalStatus(customerId)
  const labels: Record<string, string> = {
    normal: 'Normal',
    warning: 'Warning',
    critical: 'Critical',
    unknown: 'Tidak diketahui',
    no_ont: 'Belum terdata',
  }
  return labels[status] || status
}

/** Marker colour per optical status (matches docs/genieacs-parameters.md) */
const getOntColor = (customerId: any): string => {
  const ont = getOntFor(customerId)

  // Device registered but offline -> grey
  if (ont && ont.serial_number && ont.is_online === false && ont.optical_status !== 'no_ont') {
    return 'gray'
  }

  switch (getOntOpticalStatus(customerId)) {
    case 'normal':
      return 'green'
    case 'warning':
      return 'amber'
    case 'critical':
      return 'red'
    default:
      return 'gray'
  }
}

/** Format dBm value safely */
const formatDbm = (value: any): string => {
  if (value === null || value === undefined || value === '') return 'N/A'
  const num = Number(value)
  if (Number.isNaN(num)) return 'N/A'
  return `${num.toFixed(2)} dBm`
}

/** Online / offline label */
const getOntOnlineLabel = (customerId: any): string => {
  const ont = getOntFor(customerId)
  if (!ont || !ont.serial_number) return 'Belum terdata'
  if (ont.is_online) return 'Online'
  return ont.is_stale ? 'Offline (data terakhir)' : 'Offline'
}

/** IP address for a customer: prefer ONT-reported IP, fall back to network device IP */
const getOntIp = (customerId: any, fallback?: string): string => {
  const ont = getOntFor(customerId)
  if (ont?.ip_static) return ont.ip_static
  if (ont?.ip_address) return ont.ip_address
  return fallback || ''
}

// Helpers
const hasValidCoordinatePair = (latitude: any, longitude: any) => {
  if (
    latitude === null || latitude === undefined || String(latitude).trim() === '' ||
    longitude === null || longitude === undefined || String(longitude).trim() === ''
  ) return false

  const lat = Number(latitude)
  const lng = Number(longitude)
  return Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 &&
    (lat !== 0 || lng !== 0)
}

const hasValidCoordinates = (customer: any) =>
  hasValidCoordinatePair(customer.latitude, customer.longitude)

const getCustomerType = (customer: any) => {
  const isInternet = customer.is_internet === 'yes'
  const isCollab = customer.is_collaborator === 'yes'
  if (isInternet && isCollab) return 'both'
  if (isInternet) return 'internet'
  if (isCollab) return 'collaborator'
  return 'none'
}

const getTypeName = (customer: any) => {
  const type = getCustomerType(customer)
  switch (type) {
    case 'both': return 'Internet & Mitra'
    case 'internet': return 'Internet'
    case 'collaborator': return 'Mitra'
    default: return 'Belum diklasifikasikan'
  }
}

const getTypeColor = (customer: any) => {
  const type = getCustomerType(customer)
  switch (type) {
    case 'both': return 'orange'
    case 'internet': return 'blue'
    case 'collaborator': return 'green'
    default: return 'gray'
  }
}

const getCustomerDevice = (customer: any) =>
  networkDevices.value.find((device) => String(device.customer_id) === String(customer.id)) ||
  customer.network_devices?.find((device: any) => device.ip_static)

const getDevicesForCustomer = (customer: any) => {
  const devices = networkDevices.value.filter(
    (device) => String(device.customer_id) === String(customer.id) && device.ip_static
  )
  if (devices.length > 0) return devices

  return (customer.network_devices || []).filter((device: any) => device.ip_static)
}

const mapMarkers = computed(() => mapCustomers.value.flatMap((customer) => {
  const devices = getDevicesForCustomer(customer)
  if (devices.length === 0) {
    return [{
      key: `customer-${customer.id}`,
      customer,
      device: null,
      ipAddress: getOntIp(customer.id, customer.ip_static || '')
    }]
  }

  return devices.map((device: any, index: number) => ({
    key: `device-${device.id || `${customer.id}-${index}`}`,
    customer,
    device,
    ipAddress: getOntIp(customer.id, device.ip_static)
  }))
}))

const getMarkerIp = (marker: any) => marker.ipAddress

const getDeviceType = (marker: any): 'router' | 'server' | 'customer' => {
  const device = marker.device || getCustomerDevice(marker.customer)
  if (!device) return 'customer'

  const deviceDescription = [
    device.device_type,
    device.type,
    device.product?.name,
    device.asset?.name,
    device.name
  ].filter(Boolean).join(' ').toLowerCase()

  if (deviceDescription.includes('server')) return 'server'
  if (deviceDescription.includes('router')) return 'router'
  return 'customer'
}

const getMarkerTypeName = (marker: any) => {
  const type = getDeviceType(marker)
  return type === 'router' ? 'Router' : type === 'server' ? 'Server' : 'Pelanggan'
}

const formatStatusLabel = (status: string) => {
  if (status === 'up') return 'Terhubung'
  if (status === 'down') return 'Terputus'
  if (status === 'partially down') return 'Sebagian terganggu'
  return 'Tidak diketahui'
}

const getMarkerTypeColor = (marker: any) => {
  const type = getDeviceType(marker)
  return type === 'router' ? 'blue' : type === 'server' ? 'purple' : getTypeColor(marker.customer)
}

const getDeviceStatus = (marker: any): NetworkDeviceStatus => {
  const ipAddress = getMarkerIp(marker)
  if (!ipAddress) return 'unknown'

  const liveStatus = deviceStatuses.value.get(ipAddress)?.status
  if (liveStatus) return liveStatus

  return normalizeDeviceStatus(marker.device?.last_ping_status || marker.customer.last_ping_status)
}

const getDeviceLabel = (marker: any) =>
  deviceStatuses.value.get(getMarkerIp(marker))?.deviceName ||
  marker.device?.product?.name ||
  marker.device?.name ||
  getMarkerTypeName(marker)

const setMarkerRef = (ipAddress: string, marker: any) => {
  if (marker) {
    if (ipAddress) markerRefs.set(ipAddress, marker)
    lockMarker(marker)
  } else if (ipAddress) markerRefs.delete(ipAddress)
}

const setDudeMarkerRef = (deviceId: string, marker: any) => {
  if (!deviceId) return
  if (marker) {
    dudeMarkerRefs.set(deviceId, marker)
    lockMarker(marker)
  } else dudeMarkerRefs.delete(deviceId)
}

const lockMarker = (marker: any) => {
  const markerObject = marker?.leafletObject || marker?.mapObject || marker
  markerObject?.options && (markerObject.options.draggable = false)
  markerObject?.dragging?.disable()
}

const formatArea = (area: any) => {
  if (!area) return 'Area tidak diketahui'
  const parts = [area.name_village, area.name_subdistrict, area.name_city].filter(Boolean)
  return parts.join(', ') || 'Area tidak diketahui'
}

const countByType = (type: string) => {
  return filteredCustomers.value.filter(c => getCustomerType(c) === type).length
}

// Computed Data
const filteredCustomers = computed(() => {
  return customers.value.filter(customer => {
    // Company/Site
    if (selectedSite.value !== 'all' && getCustomerSite(customer) !== selectedSite.value) {
      return false
    }

    // Search
    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      const matchName = customer.name?.toLowerCase().includes(q)
      const matchPhone = customer.phone?.toLowerCase().includes(q)
      const matchAddress = customer.address?.toLowerCase().includes(q)
      if (!matchName && !matchPhone && !matchAddress) return false
    }
    
    // Area
    if (selectedArea.value && customer.area?.id !== selectedArea.value) {
      return false
    }
    
    // Type
    if (selectedType.value !== 'all' && getCustomerType(customer) !== selectedType.value) {
      return false
    }
    
    return true
  })
})

const mapCustomers = computed(() => {
  return filteredCustomers.value.filter(c => hasValidCoordinates(c))
})

const dudeMapOptions = computed(() => {
  const counts = new Map<string, number>()
  for (const d of dudeDevices.value) {
    const m = String(d.map_name || '').trim()
    if (!m) continue
    counts.set(m, (counts.get(m) || 0) + 1)
  }
  return Array.from(counts.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }))
})

const unmappedDudeCount = computed(() =>
  dudeDevices.value.filter((d) => !String(d.map_name || '').trim()).length
)

const filteredDudeDevices = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return dudeDevices.value.filter((device) => {
    if (selectedSite.value !== 'all' && getDudeSite(device) !== selectedSite.value) {
      return false
    }
    const devMap = String(device.map_name || '').trim()
    if (selectedDudeMap.value === '__unmapped__' && devMap !== '') {
      return false
    }
    if (selectedDudeMap.value !== 'all' && selectedDudeMap.value !== '__unmapped__' && devMap !== selectedDudeMap.value) {
      return false
    }
    if (!query) return true
    return [device.display_name, device.device_name, device.ip_address, device.user_name, device.address, device.map_name]
      .some((value) => String(value || '').toLowerCase().includes(query))
  })
})

const visibleSidebarDudeDevices = computed(() => filteredDudeDevices.value.slice(0, dudeListLimit.value))

const hasDudeCoordinates = (device: any) =>
  hasValidCoordinatePair(device.latitude, device.longitude)

const mappedDudeDevices = computed(() => filteredDudeDevices.value.filter(hasDudeCoordinates))

const visibleCableRoutes = computed(() => showCableRoutes.value
  ? cableRoutes.value.filter((route) => Array.isArray(route.geometry) && route.geometry.length >= 2)
  : [])
const visibleTopologyNodes = computed(() => showTopologyNodes.value
  ? topologyNodes.value.filter((node) =>
      Number.isFinite(Number(node.latitude)) && Number.isFinite(Number(node.longitude)))
  : [])

const visibleOutages = computed(() => showOutages.value
  ? outageZones.value.filter((o) => Number.isFinite(Number(o.center_lat)) && Number.isFinite(Number(o.center_lng)))
  : [])

const visibleWOMarkers = computed(() => showActiveWOs.value
  ? woMarkers.value.filter((w) => Number.isFinite(Number(w.latitude)) && Number.isFinite(Number(w.longitude)))
  : [])

const toggleDrawLinkMode = () => {
  isDrawingLink.value = !isDrawingLink.value
  if (!isDrawingLink.value) drawnPoints.value = []
}

const saveDrawnLink = async () => {
  if (drawnPoints.value.length < 2 || !linkForm.value.name.trim()) return
  isSavingLink.value = true
  try {
    await topologyAdminApi().createLink({
      name: linkForm.value.name.trim(),
      link_type: linkForm.value.link_type,
      core_count: Number(linkForm.value.core_count || 12),
      coordinates: drawnPoints.value,
    })
    notification.success('Jalur FO Tersimpan', `Jalur ${linkForm.value.name} berhasil ditambahkan`)
    isLinkModalOpen.value = false
    isDrawingLink.value = false
    drawnPoints.value = []
    linkForm.value.name = ''
    const overlayRes = await topologyAdminApi().getMapOverlay()
    const ov = overlayRes?.data || {}
    cableRoutes.value = Array.isArray(ov.links)
      ? ov.links.map((l: any) => ({ ...l, cable_type: l.link_type, total_core: l.core_count, used_core: 0, geometry: l.coordinates || [] }))
      : []
  } catch (err: any) {
    notification.error('Gagal Menyimpan Jalur FO', err?.message || 'Terjadi kesalahan')
  } finally {
    isSavingLink.value = false
  }
}

const getWOMarkerIcon = (wo: any) => {
  if (!leaflet.value) return undefined
  const color = wo.marker_color || '#f59e0b'
  return leaflet.value.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color};width:26px;height:26px;border-radius:6px;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:bold">WO</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13]
  })
}

const getCableColor = (type: string) => {
  const normalized = String(type || '').toLowerCase()
  if (normalized === 'backbone') return '#ef4444'
  if (normalized === 'distribution') return '#2563eb'
  return '#eab308'
}

const getCableWeight = (type: string) => {
  const normalized = String(type || '').toLowerCase()
  if (normalized === 'backbone') return 4
  if (normalized === 'distribution') return 3
  return 2
}

const formatCableType = (type: string) => {
  const normalized = String(type || '').toLowerCase()
  if (normalized === 'backbone') return 'Backbone'
  if (normalized === 'distribution') return 'Distribusi'
  return 'Dropcore'
}

const getTopologyNodeIcon = (node: any) => {
  if (!leaflet.value) return undefined
  const type = String(node.node_type || node.type || 'odp').toLowerCase()
  let color = '#2563eb'
  if (type === 'odp') {
    if (node.capacity_color === 'red') color = '#dc2626'
    else if (node.capacity_color === 'yellow') color = '#d97706'
    else color = '#16a34a'
  } else if (type === 'olt' || type === 'server') {
    color = '#7c3aed'
  }
  const badgeChar = type === 'odp' ? 'O' : type === 'odc' ? 'C' : 'N'
  return leaflet.value.divIcon({
    className: 'custom-marker',
    html: `<div style="background:${color};width:28px;height:28px;border-radius:${type === 'odp' ? '50%' : '5px'};border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:white;font-size:11px;font-weight:bold">${badgeChar}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14]
  })
}

// Map Interactions
const onMapReady = async (map: any) => {
  if (process.client) {
    leaflet.value = await import('leaflet')
    setTimeout(fitDefaultAreas, 100)
  }
}

const getPppoeStatus = (customer: any): 'online' | 'offline' | 'inactive' => {
  const customerId = String(customer?.id || '')
  const matchedSession = pppoeSessions.value.find((session: any) =>
    String(session.customer_id || '') === customerId ||
    String(session.customer_name || '').toLowerCase() === String(customer?.name || '').toLowerCase() ||
    String(session.name || '').toLowerCase() === String(customer?.alias || '').toLowerCase()
  )
  if (matchedSession) return 'online'

  const activation = String(customer?.user_status || customer?.status || '').toLowerCase()
  const internetStatus = String(customer?.is_internet || '').toLowerCase()
  if (internetStatus === 'no' || ['inactive', 'isolir', 'suspend', 'suspended', 'disabled'].includes(activation)) {
    return 'inactive'
  }
  return 'offline'
}

const getCustomIcon = (marker: any) => {
  if (!leaflet.value) return undefined

  const customerId = marker?.customer?.id
  const ontColor = getOntColor(customerId)

  // ONT colour palette (docs/genieacs-parameters.md)
  const ontPalette: Record<string, string> = {
    green: '#22c55e',
    amber: '#f59e0b',
    red: '#ef4444',
    gray: '#9ca3af'
  }

  // Fall back to the legacy connectivity colour when there is no ONT data at all
  const legacyStatus = getDeviceStatus(marker)
  const legacyColor = legacyStatus === 'up'
    ? '#22c55e'
    : legacyStatus === 'down'
      ? '#ef4444'
      : legacyStatus === 'partially down'
        ? '#f97316'
        : '#6b7280'

  const hasOnt = !!getOntFor(customerId)
  const pppoeStatus = getPppoeStatus(marker?.customer)
  const pppoeColor = pppoeStatus === 'online' ? '#22c55e' : pppoeStatus === 'offline' ? '#ef4444' : '#9ca3af'
  const color = marker?.customer?.is_internet === 'yes' ? pppoeColor : (hasOnt ? (ontPalette[ontColor] || '#9ca3af') : legacyColor)

  const type = getDeviceType(marker)
  const initials = type === 'router' ? 'R' : type === 'server' ? 'S' : 'C'
  const borderRadius = type === 'server' ? '6px' : type === 'router' ? '0' : '50%'
  const clipPath = type === 'router' ? 'polygon(50% 0%, 100% 100%, 0% 100%)' : 'none'

  return leaflet.value.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: ${color}; width: 32px; height: 32px; border-radius: ${borderRadius}; clip-path: ${clipPath}; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3); transition: transform 0.2s;">${initials}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  })
}

function normalizeDeviceStatus(value: string | undefined): NetworkDeviceStatus {
  const status = String(value || '').trim().toLowerCase().replace(/[\s_-]+/g, ' ')
  if (['up', 'online', 'ok'].includes(status)) return 'up'
  if (['down', 'offline'].includes(status)) return 'down'
  if (['partial down', 'partially down'].includes(status)) return 'partially down'
  return 'unknown'
}

const getDudeStatus = (device: any): NetworkDeviceStatus => {
  const liveStatus = deviceStatuses.value.get(device.ip_address)?.status
  return normalizeDeviceStatus(liveStatus || device.status)
}

const getDudeStatusColor = (device: any) => {
  const status = getDudeStatus(device)
  if (status === 'up') return 'green'
  if (status === 'down') return 'red'
  if (status === 'partially down') return 'orange'
  return 'gray'
}

const getDudeIcon = (device: any) => {
  if (!leaflet.value) return undefined
  const status = getDudeStatus(device)
  const color = status === 'up'
    ? '#22c55e'
    : status === 'down'
      ? '#ef4444'
      : status === 'partially down'
        ? '#f97316'
        : '#6b7280'
  return leaflet.value.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color:${color};width:32px;height:32px;border-radius:6px;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:13px;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3)">D</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  })
}

const editDudeDevice = (device: any) => {
  editingDudeDevice.value = device
  dudeForm.value = {
    display_name: device.display_name || '',
    user_name: device.user_name || '',
    user_phone: device.user_phone || '',
    address: device.address || '',
    notes: device.notes || '',
    latitude: hasDudeCoordinates(device) ? Number(device.latitude) : null,
    longitude: hasDudeCoordinates(device) ? Number(device.longitude) : null
  }
  isPickingDudeLocation.value = false
  isDudeEditorOpen.value = true
}

const startPickingDudeLocation = () => {
  isDudeEditorOpen.value = false
  isPickingDudeLocation.value = true
}

const handleMapClick = (event: any) => {
  if (isDrawingLink.value && event?.latlng) {
    drawnPoints.value = [...drawnPoints.value, [Number(event.latlng.lat), Number(event.latlng.lng)]]
    return
  }
  if (!isPickingDudeLocation.value || !event?.latlng) return
  dudeForm.value.latitude = Number(event.latlng.lat)
  dudeForm.value.longitude = Number(event.latlng.lng)
  isPickingDudeLocation.value = false
  isDudeEditorOpen.value = true
}

const saveDudeDetails = async () => {
  if (!editingDudeDevice.value) return
  isSavingDudeDetails.value = true
  try {
    const response = await dudeDeviceAdminApi().updateDetails(
      editingDudeDevice.value.id,
      dudeForm.value
    )
    const updatedDevice = response?.data
    if (
      typeof updatedDevice !== 'object' ||
      updatedDevice === null ||
      !('id' in updatedDevice) ||
      typeof updatedDevice.id !== 'string'
    ) {
      throw new Error('Server tidak mengembalikan data router yang diperbarui')
    }
    dudeDevices.value = dudeDevices.value.map((device) =>
      device.id === updatedDevice.id ? updatedDevice : device
    )
    isDudeEditorOpen.value = false
    notification.success('Berhasil', 'Informasi dan lokasi router berhasil disimpan')
    setTimeout(fitBounds, 100)
  } catch (error) {
    console.error('Unable to save The Dude router details:', error)
    notification.error('Gagal', error instanceof Error ? error.message : 'Gagal menyimpan informasi router')
  } finally {
    isSavingDudeDetails.value = false
  }
}

watch(latestUpdate, async (update) => {
  if (!update) return

  const nextStatuses = new Map(deviceStatuses.value)
  nextStatuses.set(update.ip_address, {
    status: update.status,
    deviceName: update.device_name
  })
  deviceStatuses.value = nextStatuses

  const existingDudeDevice = dudeDevices.value.find((device) => device.ip_address === update.ip_address)
  if (existingDudeDevice) {
    dudeDevices.value = dudeDevices.value.map((device) =>
      device.ip_address === update.ip_address
        ? {
            ...device,
            device_name: update.device_name,
            status: update.status,
            ...(update.map_name ? { map_name: update.map_name } : {})
          }
        : device
    )
  } else {
    try {
      const response = await dudeDeviceAdminApi().getAll()
      const devices = response?.data
      if (!Array.isArray(devices)) throw new Error('Server mengembalikan daftar router dengan format tidak valid')
      dudeDevices.value = devices
    } catch (error) {
      console.error('Unable to refresh The Dude devices after a status update:', error)
      notification.error('Gagal', 'Status diterima, tetapi daftar router The Dude gagal diperbarui')
    }
  }

  const mapMarker = mapMarkers.value.find((item) => getMarkerIp(item) === update.ip_address)
  const marker = markerRefs.get(update.ip_address)
  if (mapMarker && marker?.leafletObject) {
    marker.leafletObject.setIcon(getCustomIcon(mapMarker))
  }
})

const fitBounds = () => {
  if (!mapRef.value?.leafletObject || !leaflet.value) return
  
  try {
    const map = mapRef.value.leafletObject
    const coordinates = [
      ...mapCustomers.value.map((customer) => [parseFloat(customer.latitude), parseFloat(customer.longitude)]),
      ...mappedDudeDevices.value.map((device) => [Number(device.latitude), Number(device.longitude)])
    ]
    if (coordinates.length === 0) return
    const bounds = leaflet.value.latLngBounds(
      coordinates
    )
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 })
    }
  } catch (e) {
    console.error('Error fitting bounds:', e)
  }
}

const fitDefaultAreas = () => {
  if (!mapRef.value?.leafletObject || !leaflet.value) {
    const [lat, lng] = DEFAULT_AREA_CENTER
    center.value = [lat, lng]
    zoom.value = 13
    return
  }

  try {
    const map = mapRef.value.leafletObject
    const defaultCustomerCoordinates = customers.value
      .filter((customer) => {
        if (!hasValidCoordinates(customer)) return false
        const areaText = [
          customer.area?.name_village,
          customer.area?.name_subdistrict,
          customer.area?.name_city,
          customer.address
        ].filter(Boolean).join(' ').toLowerCase().replace(/[^a-z0-9 ]/g, ' ')
        return DEFAULT_AREA_NAMES.some((name) => areaText.includes(name.replace(/[^a-z0-9 ]/g, ' ').trim()))
      })
      .map((customer) => [Number(customer.latitude), Number(customer.longitude)])

    if (defaultCustomerCoordinates.length > 0) {
      const bounds = leaflet.value.latLngBounds(defaultCustomerCoordinates)
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [70, 70], maxZoom: 14 })
        return
      }
    }

    map.setView(DEFAULT_AREA_CENTER, 13)
  } catch (error) {
    console.error('Error fitting default areas:', error)
    mapRef.value?.leafletObject?.setView(DEFAULT_AREA_CENTER, 13)
  }
}

const goToMyLocation = () => {
  if (!navigator.geolocation) {
    notification.error('Gagal', 'Peramban Anda tidak mendukung geolokasi')
    return
  }
  
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (mapRef.value?.leafletObject) {
        const map = mapRef.value.leafletObject
        map.flyTo([position.coords.latitude, position.coords.longitude], 15)
      }
    },
    (error) => {
      notification.error('Gagal', 'Lokasi Anda tidak dapat ditemukan')
    }
  )
}

const focusCustomer = (customer: any) => {
  if (!hasValidCoordinates(customer)) {
    notification.warning('Peringatan', 'Pelanggan belum memiliki koordinat yang valid')
    return
  }
  
  if (window.innerWidth < 768) {
    isSidebarOpen.value = false // Close sidebar on mobile
  }
  
  if (mapRef.value?.leafletObject) {
    const map = mapRef.value.leafletObject
    const lat = parseFloat(customer.latitude)
    const lng = parseFloat(customer.longitude)
    map.flyTo([lat, lng], 16, { duration: 1.5 })
    activeCustomerId.value = customer.id
  }
}

const openInGoogleMaps = (customer: any) => {
  const url = `https://www.google.com/maps/place/${customer.latitude},${customer.longitude}`
  window.open(url, '_blank')
}

const emit = defineEmits(['view-detail'])

const viewDetail = (customer: any) => {
  // Emit event to open detail modal in parent page
  emit('view-detail', customer.id)
}

// Watchers
watch([selectedArea, selectedType, selectedSite], () => {
  // Wait a tick for computed mapCustomers to update, then fit bounds
  setTimeout(fitBounds, 100)
})

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
watch(searchQuery, () => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(fitBounds, 300)
})

onMounted(async () => {
  await fetchData()
  connectSocket()
})

onUnmounted(() => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
})
</script>

<style>
/* Global styles for leaflet overrides if needed */
.map-control-button,
.dark .map-control-button {
  background-color: #a93133 !important;
  border-color: #8f282a !important;
  color: #fff !important;
}

.map-control-button:hover,
.dark .map-control-button:hover {
  background-color: #8f282a !important;
}

.map-control-icon,
.dark .map-control-icon {
  color: #fff !important;
}

.customer-map-select-options {
  scrollbar-width: thin;
  scrollbar-color: #c78689 #f6e2e4;
}

.customer-map-select-options::-webkit-scrollbar {
  width: 8px;
}

.customer-map-select-options::-webkit-scrollbar-track {
  background: #f6e2e4;
  border-radius: 9999px;
}

.customer-map-select-options::-webkit-scrollbar-thumb {
  background: #c78689;
  border: 2px solid #f6e2e4;
  border-radius: 9999px;
}

.customer-map-select-options::-webkit-scrollbar-thumb:hover {
  background: #b86f73;
}

.dark .customer-map-sidebar {
  background-color: #f6e5e7 !important;
  color: #1f2937 !important;
}

.leaflet-popup-content-wrapper {
  border-radius: 0.75rem;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
}
.leaflet-popup-content {
  margin: 12px;
}
.custom-marker {
  background: transparent;
  border: none;
  cursor: pointer;
}
.custom-marker:hover div {
  transform: scale(1.1);
}
</style>
