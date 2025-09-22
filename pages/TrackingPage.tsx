
import React, { useEffect, useRef, useState, useMemo } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Vehicle, Load, Personnel } from '../types';
import { defaultPersonnel } from '../demoData';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { CITY_COORDINATES } from '../constants';
import { SearchIcon, TruckIcon, PackageIcon } from '../components/icons';

// Declare Leaflet's global object 'L' to satisfy TypeScript
declare const L: any;

// A simple hashing function for generating consistent random coordinates
const simpleHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0; // Convert to 32bit integer
    }
    return hash;
};


const TrackingPage: React.FC = () => {
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapInstance = useRef<any>(null);
    const markersRef = useRef<{ [key: string]: any }>({});
    const routeLineRef = useRef<any>(null);

    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: loads } = useLocalStorage<Load>('loads');
    const { data: personnel } = useLocalStorage<Personnel>('personnel', defaultPersonnel);
    
    const [activeTab, setActiveTab] = useState<'vehicles' | 'loads'>('vehicles');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedItem, setSelectedItem] = useState<Vehicle | Load | null>(null);

    const poweredVehicles = useMemo(() => vehicles.filter(v => v.type !== 'Dorse'), [vehicles]);
    const activeLoads = useMemo(() => loads.filter(l => l.status === 'Yolda' || l.status === 'Yükleniyor'), [loads]);

    const filteredVehicles = useMemo(() => 
        poweredVehicles.filter(v => v.plate.toLowerCase().includes(searchTerm.toLowerCase())), 
    [poweredVehicles, searchTerm]);
    
    const filteredLoads = useMemo(() => 
        activeLoads.filter(l => 
            l.loadNumber.toLowerCase().includes(searchTerm.toLowerCase()) || 
            l.destination.toLowerCase().includes(searchTerm.toLowerCase())
        ),
    [activeLoads, searchTerm]);
    
    // Generate simulated vehicle positions
    const vehiclePositions = useMemo(() => {
        const positions: { [key: string]: [number, number] } = {};

        poweredVehicles.forEach(v => {
            const assignedLoad = activeLoads.find(l => l.vehicleId === v.id);
            if (assignedLoad && CITY_COORDINATES[assignedLoad.origin] && CITY_COORDINATES[assignedLoad.destination]) {
                const origin = CITY_COORDINATES[assignedLoad.origin];
                const destination = CITY_COORDINATES[assignedLoad.destination];
                // Interpolate position along the route (e.g., 70% of the way)
                const progress = (simpleHash(v.id) % 50 + 20) / 100; // between 20% and 70%
                positions[v.id] = [
                    origin[0] + (destination[0] - origin[0]) * progress,
                    origin[1] + (destination[1] - origin[1]) * progress,
                ];
            } else {
                // Assign a random but consistent position for idle vehicles
                const lat = 39.9334 + (simpleHash(v.plate) % 100 / 50) - 1; // Ankara as center
                const lng = 32.8597 + (simpleHash(v.plate.split('').reverse().join('')) % 100 / 25) - 2;
                positions[v.id] = [lat, lng];
            }
        });
        return positions;
    }, [poweredVehicles, activeLoads]);


    useEffect(() => {
        if (mapContainer.current && !mapInstance.current) {
            mapInstance.current = L.map(mapContainer.current).setView([39.9334, 32.8597], 6); // Centered on Turkey
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(mapInstance.current);
        }

        // Add or update markers
        poweredVehicles.forEach(vehicle => {
            const position = vehiclePositions[vehicle.id];
            if (!position) return;
            
            const driver = personnel.find(d => activeLoads.some(l => l.driverId === d.id && l.vehicleId === vehicle.id));
            const load = activeLoads.find(l => l.vehicleId === vehicle.id);

            const popupContent = `
                <div class="font-sans">
                    <h4 class="font-bold text-md">${vehicle.plate}</h4>
                    <p class="text-sm">${vehicle.brand} ${vehicle.model}</p>
                    ${driver ? `<p class="text-sm mt-1"><b>Şoför:</b> ${driver.name} ${driver.surname}</p>` : ''}
                    ${load ? `<p class="text-sm"><b>Yük:</b> ${load.loadNumber} (${load.destination})</p>` : '<p class="text-sm text-gray-500 mt-1">Boşta</p>'}
                </div>
            `;
            
            if (markersRef.current[vehicle.id]) {
                markersRef.current[vehicle.id].setLatLng(position).setPopupContent(popupContent);
            } else {
                const icon = L.divIcon({
                  html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="${load ? '#3b82f6' : '#6b7280'}" stroke="white" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" class="drop-shadow-lg"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path><path d="M15 18H9"></path><path d="M19 18h2a1 1 0 0 0 1-1v-3.34a1 1 0 0 0-.2-.62l-1.4-1.85A1 1 0 0 0 19.3 11H15"></path><circle cx="6.5" cy="18.5" r="2.5"></circle><circle cx="16.5" cy="18.5" r="2.5"></circle></svg>`,
                  className: '',
                  iconSize: [32, 32],
                  iconAnchor: [16, 32],
                  popupAnchor: [0, -32]
                });

                markersRef.current[vehicle.id] = L.marker(position, {icon})
                    .addTo(mapInstance.current)
                    .bindPopup(popupContent);
            }
        });

    }, [poweredVehicles, personnel, activeLoads, vehiclePositions]);
    
    const handleSelect = (item: Vehicle | Load) => {
        setSelectedItem(item);
        const map = mapInstance.current;
        if (!map) return;

        // Clear previous route line
        if (routeLineRef.current) {
            map.removeLayer(routeLineRef.current);
            routeLineRef.current = null;
        }

        let vehicle: Vehicle | undefined;
        let load: Load | undefined;

        if ('plate' in item) { // It's a Vehicle
            vehicle = item;
            load = activeLoads.find(l => l.vehicleId === vehicle?.id);
        } else { // It's a Load
            load = item;
            vehicle = poweredVehicles.find(v => v.id === load?.vehicleId);
        }

        if (vehicle && vehiclePositions[vehicle.id]) {
            const pos = vehiclePositions[vehicle.id];
            map.setView(pos, 10);
            markersRef.current[vehicle.id]?.openPopup();

            if (load && CITY_COORDINATES[load.origin] && CITY_COORDINATES[load.destination]) {
                const origin = CITY_COORDINATES[load.origin];
                const destination = CITY_COORDINATES[load.destination];
                routeLineRef.current = L.polyline([origin, destination], { color: 'blue', dashArray: '5, 10' }).addTo(map);
                map.fitBounds(L.latLngBounds([origin, pos, destination]), { padding: [50, 50] });
            }
        }
    };


    const renderList = () => {
        const listItems = activeTab === 'vehicles' ? filteredVehicles : filteredLoads;

        return (
            <ul className="divide-y dark:divide-gray-700">
               {listItems.map(item => {
                   const isSelected = selectedItem?.id === item.id;
                   const vehicle = 'plate' in item ? item : poweredVehicles.find(v => v.id === item.vehicleId);
                   const load = 'loadNumber' in item ? item : activeLoads.find(l => l.vehicleId === item.id);
                   
                   return (
                       <li 
                        key={item.id} 
                        className={`p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 ${isSelected ? 'bg-primary-100 dark:bg-primary-900/50' : ''}`}
                        onClick={() => handleSelect(item)}
                       >
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-3">
                                    <div className={`flex-shrink-0 flex items-center justify-center h-8 w-8 rounded-full ${load ? 'bg-blue-100 dark:bg-blue-900 text-blue-500' : 'bg-gray-100 dark:bg-gray-600 text-gray-500'}`}>
                                        {'plate' in item ? <TruckIcon className="h-5 w-5"/> : <PackageIcon className="h-5 w-5"/>}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-sm">{ 'plate' in item ? item.plate : item.loadNumber }</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            { 'plate' in item ? (load ? load.destination : 'Boşta') : vehicle?.plate }
                                        </p>
                                    </div>
                                </div>
                                <span className={`w-2.5 h-2.5 rounded-full ${load ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                            </div>
                       </li>
                   );
               })}
            </ul>
        );
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Canlı Takip</h1>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-12rem)]">
                <Card className="lg:col-span-1 flex flex-col">
                    <div className="p-3 border-b dark:border-gray-700">
                        <div className="flex bg-gray-100 dark:bg-gray-900 rounded-md p-1">
                            <button onClick={() => setActiveTab('vehicles')} className={`w-1/2 p-1.5 text-sm rounded-md transition-colors ${activeTab === 'vehicles' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}>Araçlar</button>
                            <button onClick={() => setActiveTab('loads')} className={`w-1/2 p-1.5 text-sm rounded-md transition-colors ${activeTab === 'loads' ? 'bg-white dark:bg-gray-700 shadow-sm' : ''}`}>Aktif Yükler</button>
                        </div>
                        <div className="relative mt-3">
                            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
                            <Input 
                                type="text"
                                placeholder="Ara..."
                                className="pl-10"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="flex-grow overflow-y-auto">
                        {renderList()}
                    </div>
                </Card>
                <Card className="lg:col-span-3">
                    <div ref={mapContainer} className="w-full h-full rounded-lg"></div>
                </Card>
            </div>
        </div>
    );
};

export default TrackingPage;