





import React, { createContext, useState, useEffect } from 'react';
import type { Settings, Vehicle, FinancialAccount, PromissoryNote } from '../types';
import useLocalStorage from '../hooks/useLocalStorage';

type Theme = 'light' | 'dark';

interface ToastMessage {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}

export interface Notification {
    id: string;
    message: string;
    type: 'warning' | 'info' | 'error';
    relatedId: string; 
    relatedType: 'vehicle' | 'account' | 'promissory_note';
}

interface AppContextType {
    theme: Theme;
    toggleTheme: () => void;
    settings: Settings | null;
    saveSettings: (newSettings: Settings) => void;
    showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
    notifications: Notification[];
    dismissNotification: (id: string) => void;
}

export const AppContext = createContext<AppContextType>({
    theme: 'light',
    toggleTheme: () => {},
    settings: null,
    saveSettings: () => {},
    showToast: () => {},
    notifications: [],
    dismissNotification: () => {},
});

const defaultSettings: Settings[] = [
    {
        id: '1',
        companyName: 'TMS Lojistik A.Ş.',
        companyLogo: '🚚',
        logoSizeMode: 'contain',
        logoHeight: 40,
        primaryColor: '#3b82f6',
        companyVKN: '1234567890',
        companyPhone: '0212 555 0000',
        companyEmail: 'info@tms.com',
        shipperConfirmationRules: `Araç, belirtilen yükleme saatinden en az 1 saat önce yükleme yerinde olmalıdır.
Yükleme ve boşaltma evrakları (irsaliye, vb.) eksiksiz olarak imzalatılmalı ve bir kopyası tarafımıza iletilmelidir.
Taşıma sırasında oluşabilecek herhangi bir hasar, gecikme veya problem derhal bildirilmelidir.
Sürücü ve araç bilgileri (plaka, telefon) sevkiyat öncesi teyit edilmelidir.
Ödeme, evrakların eksiksiz teslimini takiben 30 gün içinde yapılacaktır.`,
        // FIX: Add 'createdAt' to conform to the BaseEntity type.
        createdAt: new Date().toISOString(),
    }
];


// --- Theme Color Utilities ---

const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
        ? {
              r: parseInt(result[1], 16),
              g: parseInt(result[2], 16),
              b: parseInt(result[3], 16),
          }
        : null;
};

/**
 * Mixes a color with white (p > 0) or black (p < 0).
 * @param {string} color - The hex color.
 * @param {number} percent - The percentage to mix (-1.0 to 1.0).
 * @returns {string} The new hex color.
 */
const shadeHexColor = (color: string, percent: number): string => {
    let f=parseInt(color.slice(1),16),t=percent<0?0:255,p=percent<0?percent*-1:percent,R=f>>16,G=f>>8&0x00FF,B=f&0x0000FF;
    const newR = Math.round((t-R)*p)+R;
    const newG = Math.round((t-G)*p)+G;
    const newB = Math.round((t-B)*p)+B;
    return "#"+(0x1000000+(newR)*0x10000+(newG)*0x100+(newB)).toString(16).slice(1);
}

const updateThemeColor = (baseHex: string) => {
    if (!baseHex || !/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(baseHex)) {
        return; // Invalid hex
    }
    const shades = {
        '50': shadeHexColor(baseHex, 0.9),
        '100': shadeHexColor(baseHex, 0.75),
        '200': shadeHexColor(baseHex, 0.6),
        '300': shadeHexColor(baseHex, 0.4),
        '400': shadeHexColor(baseHex, 0.2),
        '500': baseHex,
        '600': shadeHexColor(baseHex, -0.1),
        '700': shadeHexColor(baseHex, -0.2),
        '800': shadeHexColor(baseHex, -0.3),
        '900': shadeHexColor(baseHex, -0.5),
        '950': shadeHexColor(baseHex, -0.7),
    };

    const root = document.documentElement;
    for (const [shade, hex] of Object.entries(shades)) {
        const rgb = hexToRgb(hex);
        if (rgb) {
            root.style.setProperty(`--color-primary-${shade}`, `${rgb.r} ${rgb.g} ${rgb.b}`);
        }
    }
}


export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>(() => {
        const storedTheme = localStorage.getItem('tms_theme') as Theme;
        return storedTheme || 'light';
    });

    const { data: settingsData, upsert } = useLocalStorage<Settings>('settings', defaultSettings);
    const { data: vehicles } = useLocalStorage<Vehicle>('vehicles');
    const { data: financialAccounts } = useLocalStorage<FinancialAccount>('financialAccounts');
    const { data: promissoryNotes } = useLocalStorage<PromissoryNote>('promissory_notes');
    const [toasts, setToasts] = useState<ToastMessage[]>([]);
    const [notifications, setNotifications] = useState<Notification[]>([]);

    const settings = settingsData.length > 0 ? settingsData[0] : null;

    useEffect(() => {
        if (settings?.primaryColor) {
            updateThemeColor(settings.primaryColor);
        }
    }, [settings?.primaryColor]);


    const toggleTheme = () => {
        setTheme(prevTheme => {
            const newTheme = prevTheme === 'light' ? 'dark' : 'light';
            localStorage.setItem('tms_theme', newTheme);
            return newTheme;
        });
    };

    const saveSettings = (newSettings: Settings) => {
        upsert(newSettings);
    };
    
    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        const newToast: ToastMessage = { id: Date.now(), message, type };
        setToasts(prev => [...prev, newToast]);
        setTimeout(() => {
            setToasts(currentToasts => currentToasts.filter(t => t.id !== newToast.id));
        }, 3000);
    };

    const dismissNotification = (id: string) => {
        setNotifications(current => current.filter(n => n.id !== id));
    };

    useEffect(() => {
        const checkInspections = (): Notification[] => {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            
            const inspectionNotifications: Notification[] = [];
            vehicles.forEach(v => {
                if (v.inspectionDate && v.type !== 'Dorse') {
                    const inspectionDate = new Date(v.inspectionDate);
                    const diffTime = inspectionDate.getTime() - now.getTime();
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    
                    if (diffDays <= 30) {
                        const message = diffDays < 0
                            ? `${v.plate} plakalı aracın muayenesi ${Math.abs(diffDays)} gün geçmiş.`
                            : `${v.plate} plakalı aracın muayenesi ${diffDays} gün içinde dolacak.`;
                            
                        inspectionNotifications.push({
                            id: `insp-${v.id}`,
                            message,
                            type: diffDays < 0 ? 'error' : 'warning',
                            relatedId: v.id,
                            relatedType: 'vehicle'
                        });
                    }
                }
            });
            return inspectionNotifications;
        };
        
        const checkCreditCardPayments = (): Notification[] => {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const currentDay = now.getDate();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            const ccNotifications: Notification[] = [];
            financialAccounts.filter(acc => acc.type === 'Kredi Kartı').forEach(card => {
                if (card.statementDay && card.paymentDueDay) {
                    let dueDate: Date;
                    
                    if (currentDay > card.statementDay) {
                        dueDate = new Date(currentYear, currentMonth + 1, card.paymentDueDay);
                    } else {
                        dueDate = new Date(currentYear, currentMonth, card.paymentDueDay);
                    }
                    dueDate.setHours(0,0,0,0);

                    const diffTime = dueDate.getTime() - now.getTime();
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    
                    const reminderDays = card.reminderDays || 7;

                    if (diffDays <= reminderDays && diffDays >= -3) { // Show from X days before until 3 days after due date
                         const message = diffDays < 0
                            ? `${card.name} kartının son ödeme tarihi ${Math.abs(diffDays)} gün geçmiş.`
                            : `${card.name} kartının son ödeme tarihi yaklaşıyor (${diffDays} gün kaldı).`;
                            
                        ccNotifications.push({
                            id: `cc-due-${card.id}`,
                            message,
                            type: diffDays < 0 ? 'error' : 'warning',
                            relatedId: card.id, 
                            relatedType: 'account'
                        });
                    }
                }
            });
            return ccNotifications;
        };

        const checkMaintenance = (): Notification[] => {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const maintenanceNotifications: Notification[] = [];

            vehicles.forEach(v => {
                // KM-based check
                if (v.oilChangeKmInterval && v.lastOilChangeKm && v.km) {
                    const nextServiceKm = v.lastOilChangeKm + v.oilChangeKmInterval;
                    const kmRemaining = nextServiceKm - v.km;
                    if (kmRemaining <= 1000) {
                         maintenanceNotifications.push({
                            id: `maint-km-${v.id}`,
                            message: kmRemaining < 0
                                ? `${v.plate} plakalı aracın yağ bakımı ${Math.abs(kmRemaining).toLocaleString()} km geçmiş.`
                                : `${v.plate} plakalı aracın yağ bakımına ${kmRemaining.toLocaleString()} km kaldı.`,
                            type: kmRemaining < 0 ? 'error' : 'warning',
                            relatedId: v.id,
                            relatedType: 'vehicle',
                        });
                    }
                }

                // Date-based check
                if (v.oilChangeDateInterval && v.lastOilChangeDate) {
                    const lastDate = new Date(v.lastOilChangeDate);
                    const nextServiceDate = new Date(lastDate.valueOf());
                    nextServiceDate.setMonth(nextServiceDate.getMonth() + v.oilChangeDateInterval);
                    nextServiceDate.setHours(0, 0, 0, 0);

                    const diffTime = nextServiceDate.getTime() - now.getTime();
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    if(diffDays <= 30) {
                         maintenanceNotifications.push({
                            id: `maint-date-${v.id}`,
                            message: diffDays < 0
                                ? `${v.plate} plakalı aracın periyodik bakım tarihi ${Math.abs(diffDays)} gün geçmiş.`
                                : `${v.plate} plakalı aracın periyodik bakımına ${diffDays} gün kaldı.`,
                            type: diffDays < 0 ? 'error' : 'warning',
                            relatedId: v.id,
                            relatedType: 'vehicle'
                        });
                    }
                }
            });
            return maintenanceNotifications;
        };

        const checkPromissoryNotes = (): Notification[] => {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            const noteNotifications: Notification[] = [];
            const activeStatuses: PromissoryNote['status'][] = ['Portföyde', 'Tahsilde'];

            promissoryNotes.filter(note => activeStatuses.includes(note.status)).forEach(note => {
                const dueDate = new Date(note.dueDate);
                dueDate.setHours(0, 0, 0, 0);
                const diffTime = dueDate.getTime() - now.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                const reminderDays = 7;
                const isReceivable = note.type.includes('Alınan');

                if (diffDays <= reminderDays) {
                    const message = diffDays < 0
                        ? `${note.noteNumber} numaralı ${isReceivable ? 'alacak' : 'ödeme'} ${note.type.toLowerCase()} vadesi ${Math.abs(diffDays)} gün geçmiş.`
                        : `${note.noteNumber} numaralı ${isReceivable ? 'alacak' : 'ödeme'} ${note.type.toLowerCase()} vadesine ${diffDays} gün kaldı.`;

                    noteNotifications.push({
                        id: `note-due-${note.id}`,
                        message,
                        type: diffDays < 0 ? 'error' : 'warning',
                        relatedId: note.id,
                        relatedType: 'promissory_note'
                    });
                }
            });
            return noteNotifications;
        }

        const runAllChecks = () => {
            const inspectionNotifs = checkInspections();
            const ccNotifs = checkCreditCardPayments();
            const maintenanceNotifs = checkMaintenance();
            const noteNotifs = checkPromissoryNotes();
            setNotifications([...inspectionNotifs, ...ccNotifs, ...maintenanceNotifs, ...noteNotifs]);
        };

        runAllChecks();
        const intervalId = setInterval(runAllChecks, 60000); // Check every minute
        
        return () => clearInterval(intervalId); // Cleanup on unmount

    }, [vehicles, financialAccounts, promissoryNotes]);

    useEffect(() => {
        document.documentElement.className = theme;
    }, [theme]);
    

    return (
        <AppContext.Provider value={{ theme, toggleTheme, settings, saveSettings, showToast, notifications, dismissNotification }}>
            {children}
            <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
                {toasts.map(toast => (
                    <div key={toast.id} className={`flex items-center gap-3 p-4 rounded-lg shadow-lg text-white animate-fade-in-up
                        ${toast.type === 'success' ? 'bg-green-500' : ''}
                        ${toast.type === 'error' ? 'bg-red-500' : ''}
                        ${toast.type === 'info' ? 'bg-blue-500' : ''}
                    `}>
                        <span>{toast.message}</span>
                    </div>
                ))}
            </div>
        </AppContext.Provider>
    );
};