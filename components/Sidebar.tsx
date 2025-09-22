

import React, { useContext, useState } from 'react';
import { AppContext } from '../contexts/AppContext';
import { AuthContext } from '../contexts/AuthContext';
import type { Permission } from '../types';
import {
    DashboardIcon, PackageIcon, UsersIcon, UserIcon, TruckIcon,
    WrenchIcon, CalendarIcon, FolderIcon, BarChartIcon, BriefcaseIcon, SettingsIcon, LogOutIcon, XIcon,
    BuildingIcon, CalculatorIcon,
    ChevronDownIcon,
    BanknoteIcon,
    
    
} from './icons';

interface SidebarProps {
    currentPage: string;
    setCurrentPage: (page: any) => void;
    sidebarOpen: boolean;
    setSidebarOpen: (open: boolean) => void;
}

interface SubMenuItem {
    id: string;
    label: string;
    permission: Permission;
    icon: React.FC<any>;
    // FIX: Added optional children to SubMenuItem to allow for nested menus, resolving a type error.
    children?: SubMenuItem[];
}

interface MenuItem {
    id: string;
    icon: React.FC<any>;
    label: string;
    permission: Permission;
    children?: SubMenuItem[];
}


const menuItems: MenuItem[] = [
    { id: 'dashboard', icon: DashboardIcon, label: 'Dashboard', permission: 'dashboard:view' },
    {
        id: 'operations-parent',
        icon: PackageIcon,
        label: 'Operasyonlar',
        permission: 'loads:view',
        children: [
            { id: 'loads', icon: PackageIcon, label: 'Yükler', permission: 'loads:view' },
        ]
    },
    {
        id: 'records-parent',
        icon: FolderIcon,
        label: 'Kayıtlar',
        permission: 'customers:view',
        children: [
            { id: 'customers', icon: UsersIcon, label: 'Müşteriler', permission: 'customers:view' },
            { id: 'suppliers', icon: BuildingIcon, label: 'Tedarikçiler', permission: 'suppliers:view' },
            { id: 'shippers', icon: BriefcaseIcon, label: 'Nakliyeciler', permission: 'shippers:view' },
            { id: 'drivers', icon: UserIcon, label: 'Personel', permission: 'drivers:view' },
            { 
                id: 'fleet-parent',
                icon: TruckIcon,
                label: 'Filo',
                permission: 'vehicles:view',
                children: [
                     { id: 'vehicles', icon: TruckIcon, label: 'Araç Listesi', permission: 'vehicles:view' },
                ]
            },
        ]
    },
    {
        id: 'maintenance-parent',
        icon: WrenchIcon,
        label: 'Servis & Bakım',
        permission: 'maintenance:view',
        children: [
            { id: 'maintenance', icon: WrenchIcon, label: 'Bakım Kayıtları', permission: 'maintenance:view' },
        ]
    },
    { 
        id: 'accounting-parent', 
        icon: CalculatorIcon, 
        label: 'Muhasebe', 
        permission: 'accounting:view', 
        children: [
            { id: 'accounting', icon: CalculatorIcon, label: 'Genel Bakış', permission: 'accounting:view' },
            { id: 'invoices', icon: FolderIcon, label: 'Faturalar', permission: 'invoices:view' },
            { id: 'expenses', icon: PackageIcon, label: 'Masraflar', permission: 'expenses:view' },
            { id: 'promissory-notes', icon: BanknoteIcon, label: 'Çek/Senetler', permission: 'promissory-notes:view' },
            { id: 'fuel', icon: PackageIcon, label: 'Yakıt Yönetimi', permission: 'fuel:view' },
            { id: 'payroll', icon: UserIcon, label: 'Personel Ödemeleri', permission: 'payroll:view' },
        ]
    },
    { 
        id: 'analytics-parent', 
        icon: BarChartIcon, 
        label: 'Raporlar', 
        permission: 'analytics:view',
        children: [
            { id: 'analytics', icon: BarChartIcon, label: 'Analizler', permission: 'analytics:view' },
            { id: 'crm', icon: UsersIcon, label: 'CRM', permission: 'crm:view' },
            { id: 'documents', icon: FolderIcon, label: 'Evraklar', permission: 'documents:view' },
        ]
    },
    { id: 'settings', icon: SettingsIcon, label: 'Ayarlar', permission: 'settings:company' }
];

const Sidebar: React.FC<SidebarProps> = ({ currentPage, setCurrentPage, sidebarOpen, setSidebarOpen }) => {
    const { settings } = useContext(AppContext);
    const { user, logout } = useContext(AuthContext);

    // FIX: Replaced the simple openMenus initialization with a recursive function to correctly open all parent menus of a deeply nested active page.
    const [openMenus, setOpenMenus] = useState(() => {
        const newOpenMenus = new Set<string>();
        const findParents = (items: (MenuItem | SubMenuItem)[], pageId: string): boolean => {
            for (const item of items) {
                if (item.id === pageId) {
                    return true;
                }
                if (item.children) {
                    if (findParents(item.children, pageId)) {
                        newOpenMenus.add(item.id);
                        return true;
                    }
                }
            }
            return false;
        };
        findParents(menuItems, currentPage);
        return newOpenMenus;
    });

    const hasPermission = (item: MenuItem | SubMenuItem) => {
        if (!user?.permissions) return false;

        if (item.children) {
            return item.children.some(child => hasPermission(child));
        }

        const permission = item.permission;
        if (permission === 'settings:company') {
            return user.permissions.includes('settings:company') || user.permissions.includes('settings:users');
        }
        
        if (!permission.includes(':')) {
             return user.permissions.includes(permission);
        }

        const module = permission.split(':')[0];
        return user.permissions.some(p => p.startsWith(module));
    };

    return (
        <>
            {/* Mobile sidebar */}
            <div className={`fixed inset-0 flex z-40 md:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
                <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)}></div>
                <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white dark:bg-gray-800">
                    <div className="absolute top-0 right-0 -mr-12 pt-2">
                        <button
                            type="button"
                            className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
                            onClick={() => setSidebarOpen(false)}
                        >
                            <span className="sr-only">Close sidebar</span>
                            <XIcon className="h-6 w-6 text-white" />
                        </button>
                    </div>
                    <SidebarContent 
                        settings={settings} 
                        logout={logout} 
                        menuItems={menuItems} 
                        hasPermission={hasPermission}
                        currentPage={currentPage}
                        setCurrentPage={setCurrentPage}
                        setSidebarOpen={setSidebarOpen}
                        openMenus={openMenus}
                        setOpenMenus={setOpenMenus}
                    />
                </div>
                <div className="flex-shrink-0 w-14"></div>
            </div>

            {/* Desktop sidebar */}
            <div className="hidden md:flex md:flex-shrink-0">
                <div className="flex flex-col w-64">
                    <div className="flex flex-col h-0 flex-1">
                        <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
                           <SidebarContent 
                                settings={settings} 
                                logout={logout} 
                                menuItems={menuItems}
                                hasPermission={hasPermission}
                                currentPage={currentPage}
                                setCurrentPage={setCurrentPage}
                                setSidebarOpen={setSidebarOpen}
                                openMenus={openMenus}
                                setOpenMenus={setOpenMenus}
                           />
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};


const SidebarContent: React.FC<{
    settings: any,
    logout: () => void,
    menuItems: MenuItem[],
    hasPermission: (item: MenuItem | SubMenuItem) => boolean,
    currentPage: string,
    setCurrentPage: (page: any) => void,
    setSidebarOpen: (open: boolean) => void,
    openMenus: Set<string>,
    setOpenMenus: React.Dispatch<React.SetStateAction<Set<string>>>
}> = (props) => {
    const { settings, logout, menuItems, hasPermission, currentPage, setCurrentPage, setSidebarOpen, openMenus, setOpenMenus } = props;
    
    const hasImageLogo = settings?.companyLogo && settings.companyLogo.startsWith('data:image');
    const isFullWidthLogo = hasImageLogo && settings?.logoSizeMode === 'fullWidth';
    
    const logoContainerClasses = `flex items-center flex-shrink-0 min-h-[64px] ${isFullWidthLogo ? '' : 'px-4'}`;
    
    const logoStyle: React.CSSProperties = {};
    if (hasImageLogo) {
        if (isFullWidthLogo) {
            logoStyle.maxHeight = `${settings?.logoHeight || 64}px`;
        } else {
            logoStyle.height = `${settings?.logoHeight || 40}px`;
        }
    }

    const toggleMenu = (id: string) => {
        setOpenMenus(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) newSet.delete(id);
            else newSet.add(id);
            return newSet;
        });
    };

    // FIX: Updated isChildActive to be recursive, allowing parent menus to be highlighted correctly even for deeply nested active pages.
    const isChildActive = (item: MenuItem | SubMenuItem): boolean => {
        return item.children?.some(child => child.id === currentPage || isChildActive(child)) || false;
    };

    return (
    <>
        <div className={logoContainerClasses}>
            {hasImageLogo ? (
                <div className={`w-full flex ${isFullWidthLogo ? 'justify-start' : 'justify-center'}`}>
                    <img 
                        src={settings.companyLogo} 
                        alt={settings.companyName || 'Şirket Logosu'}
                        className={isFullWidthLogo
                            ? "w-full h-auto object-contain"
                            : "w-auto max-w-full object-contain"
                        }
                        style={logoStyle}
                    />
                </div>
            ) : (
                <div className="flex items-center w-full px-4">
                    <div className="text-3xl mr-2">{settings?.companyLogo || '🚚'}</div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white truncate">{settings?.companyName || 'TMS Pro'}</h1>
                </div>
            )}
        </div>
        <nav className="mt-5 flex-1 px-2 space-y-1">
            {menuItems.map(item => {
                if (!hasPermission(item)) return null;

                const isParentActive = isChildActive(item);

                return (
                    <div key={item.id}>
                        {!item.children || item.children.length === 0 ? (
                            <a
                                href="#"
                                onClick={(e) => { e.preventDefault(); setCurrentPage(item.id); setSidebarOpen(false); }}
                                className={`flex items-center px-3 py-2.5 text-sm font-medium rounded-md group transition-colors duration-200 ${
                                    currentPage === item.id
                                        ? 'bg-primary-600 text-white'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                                }`}
                            >
                                <item.icon className={`mr-3 h-6 w-6 ${currentPage === item.id ? 'text-white' : 'text-primary-400 dark:text-primary-400 group-hover:text-primary-500 dark:group-hover:text-primary-300'}`} />
                                {item.label}
                            </a>
                        ) : (
                            <>
                                <button
                                    onClick={() => toggleMenu(item.id)}
                                    className={`flex items-center justify-between w-full px-3 py-2.5 text-sm font-medium rounded-md group transition-colors duration-200 ${
                                        isParentActive
                                            ? 'bg-gray-100 dark:bg-gray-700'
                                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                                    }`}
                                >
                                    <span className="flex items-center">
                                        <item.icon className={`mr-3 h-6 w-6 ${isParentActive ? 'text-primary-500' : 'text-primary-400 dark:text-primary-400 group-hover:text-primary-500 dark:group-hover:text-primary-300'}`} />
                                        {item.label}
                                    </span>
                                    <ChevronDownIcon className={`h-5 w-5 transition-transform ${openMenus.has(item.id) ? 'rotate-180' : ''}`} />
                                </button>
                                {/* FIX: Updated menu rendering logic to handle nested submenus correctly, allowing for multi-level navigation. */}
                                {openMenus.has(item.id) && (
                                    <div className="mt-1 space-y-1 pl-6">
                                        {item.children.map(child => {
                                            if (!hasPermission(child)) return null;

                                            if (child.children && child.children.length > 0) {
                                                const isGrandchildActive = isChildActive(child);
                                                return (
                                                    <div key={child.id}>
                                                        <button
                                                            onClick={() => toggleMenu(child.id)}
                                                            className={`flex items-center justify-between w-full px-3 py-2 text-sm font-medium rounded-md group transition-colors duration-200 ${
                                                                isGrandchildActive
                                                                    ? 'bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white'
                                                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                                            }`}
                                                        >
                                                            <span className="flex items-center">
                                                                <child.icon className={`mr-3 h-5 w-5 flex-shrink-0 ${isGrandchildActive ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'}`} />
                                                                {child.label}
                                                            </span>
                                                            <ChevronDownIcon className={`h-5 w-5 transition-transform ${openMenus.has(child.id) ? 'rotate-180' : ''}`} />
                                                        </button>
                                                        {openMenus.has(child.id) && (
                                                            <div className="mt-1 space-y-1 pl-6">
                                                                {child.children.map(grandchild => {
                                                                    if (!hasPermission(grandchild)) return null;
                                                                    const isGrandchildLinkActive = currentPage === grandchild.id;
                                                                    return (
                                                                        <a
                                                                            key={grandchild.id}
                                                                            href="#"
                                                                            onClick={(e) => { e.preventDefault(); setCurrentPage(grandchild.id); setSidebarOpen(false); }}
                                                                            className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md group transition-colors duration-200 ${
                                                                                isGrandchildLinkActive
                                                                                    ? 'bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white'
                                                                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                                                            }`}
                                                                        >
                                                                            <grandchild.icon className={`mr-3 h-5 w-5 flex-shrink-0 ${isGrandchildLinkActive ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'}`} />
                                                                            {grandchild.label}
                                                                        </a>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            }

                                            const isChildLinkActive = currentPage === child.id;
                                            return (
                                                <a
                                                    key={child.id}
                                                    href="#"
                                                    onClick={(e) => { e.preventDefault(); setCurrentPage(child.id); setSidebarOpen(false); }}
                                                    className={`flex items-center w-full px-3 py-2 text-sm font-medium rounded-md group transition-colors duration-200 ${
                                                        isChildLinkActive
                                                            ? 'bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-white'
                                                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                                                    }`}
                                                >
                                                    <child.icon className={`mr-3 h-5 w-5 flex-shrink-0 ${isChildLinkActive ? 'text-gray-700 dark:text-gray-200' : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'}`} />
                                                    {child.label}
                                                </a>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                );
            })}
        </nav>
        <div className="flex-shrink-0 flex border-t border-gray-200 dark:border-gray-700 p-4">
            <a href="#" onClick={logout} className="flex-shrink-0 w-full group block">
                <div className="flex items-center">
                    <LogOutIcon className="h-6 w-6 text-gray-400 group-hover:text-gray-500" />
                    <div className="ml-3">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-200 group-hover:text-gray-900 dark:group-hover:text-white">
                            Çıkış Yap
                        </p>
                    </div>
                </div>
            </a>
        </div>
    </>
    )
}

export default Sidebar;