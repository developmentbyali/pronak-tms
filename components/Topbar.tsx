

import React, { useContext, useState, useRef, useEffect } from 'react';
import { AppContext } from '../contexts/AppContext';
import { SunIcon, MoonIcon, BellIcon, XIcon, AlertTriangleIcon } from './icons';
import Button from './ui/Button';
import CurrencyManager from './CurrencyManager';

interface TopbarProps {
    setSidebarOpen: (open: boolean) => void;
}

const Topbar: React.FC<TopbarProps> = ({ setSidebarOpen }) => {
    const { theme, toggleTheme, notifications, dismissNotification } = useContext(AppContext);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const notificationsRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
                setIsNotificationsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);


    return (
        <div className="relative z-10 flex-shrink-0 flex h-16 bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
            <button
                type="button"
                className="px-4 border-r border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 md:hidden"
                onClick={() => setSidebarOpen(true)}
            >
                <span className="sr-only">Open sidebar</span>
                <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h7" />
                </svg>
            </button>
            <div className="flex-1 px-4 flex justify-end">
                <div className="ml-4 flex items-center md:ml-6 space-x-2">
                     <CurrencyManager />
                     <div className="relative" ref={notificationsRef}>
                        <Button variant="ghost" size="icon" onClick={() => setIsNotificationsOpen(o => !o)}>
                            <BellIcon className="h-5 w-5" />
                            {notifications.length > 0 && (
                                <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                                    {notifications.length}
                                </span>
                            )}
                        </Button>
                        {isNotificationsOpen && (
                            <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-20">
                                <div className="p-3 font-semibold border-b dark:border-gray-700 text-gray-800 dark:text-gray-200">Bildirimler</div>
                                 {notifications.length > 0 ? (
                                    <ul className="max-h-80 overflow-y-auto divide-y dark:divide-gray-700">
                                        {notifications.map(n => (
                                            <li key={n.id} className="p-3 text-sm flex items-start gap-3">
                                                <span className="text-yellow-500 mt-0.5 flex-shrink-0"><AlertTriangleIcon className="h-5 w-5" /></span>
                                                <p className="flex-grow text-gray-700 dark:text-gray-300">{n.message}</p>
                                                <button onClick={() => dismissNotification(n.id)} className="flex-shrink-0">
                                                    <XIcon className="h-4 w-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="p-4 text-center text-sm text-gray-500">Okunmamış bildirim yok.</div>
                                )}
                            </div>
                        )}
                    </div>
                    <Button variant="ghost" size="icon" onClick={toggleTheme}>
                        {theme === 'light' ? <MoonIcon className="h-5 w-5" /> : <SunIcon className="h-5 w-5" />}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default Topbar;