
import { useState, useEffect, useCallback } from 'react';
import type { BaseEntity, AuditLog } from '../types';

const logAudit = (action: 'create' | 'update' | 'delete', entityType: string, entityId: string, details: string) => {
    const ignoredTables = ['audit_logs', 'currency_rates', 'users'];
    if (ignoredTables.includes(entityType)) return;

    try {
        const userId = window.localStorage.getItem('tms_user_id');
        if (!userId) {
            console.warn('Audit log: User not found, logging action anonymously.');
        }

        const newLog: Omit<AuditLog, 'id' | 'createdAt'> = {
            timestamp: new Date().toISOString(),
            userId: userId || 'anonymous',
            action,
            entityType: entityType.replace(/_/g, ' '), // a/c_statement -> a/c statement
            entityId,
            details,
        };
        
        const logKey = 'tms_audit_logs';
        const existingLogsJson = window.localStorage.getItem(logKey);
        const existingLogs: AuditLog[] = existingLogsJson ? JSON.parse(existingLogsJson) : [];
        
        const logToSave: AuditLog = {
            ...newLog,
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            createdAt: new Date().toISOString(),
        }

        existingLogs.unshift(logToSave);
        
        // Cap the log size at 500 entries for performance
        if (existingLogs.length > 500) {
            existingLogs.length = 500;
        }

        window.localStorage.setItem(logKey, JSON.stringify(existingLogs));
    } catch (error) {
        console.error("Failed to write to audit log:", error);
    }
};


const useLocalStorage = <T extends BaseEntity,>(table: string, defaultData: T[] = []) => {
    const [data, setData] = useState<T[]>(() => {
        try {
            const item = window.localStorage.getItem(`tms_${table}`);
            const parsed = item ? JSON.parse(item) : null;
            // If there's no stored data, or if it's an empty array and we HAVE default data, use default data.
            if (!parsed || (Array.isArray(parsed) && parsed.length === 0 && defaultData.length > 0)) {
                return defaultData;
            }
            return parsed;
        } catch (error) {
            console.error(`Error parsing localStorage for ${table}:`, error);
            return defaultData;
        }
    });

    useEffect(() => {
        // This effect ensures that localStorage is seeded if it's empty or corrupted.
        try {
            const item = window.localStorage.getItem(`tms_${table}`);
            const parsed = item ? JSON.parse(item) : null;
            if (!parsed || (Array.isArray(parsed) && parsed.length === 0 && defaultData.length > 0)) {
                 window.localStorage.setItem(`tms_${table}`, JSON.stringify(defaultData));
                 setData(defaultData);
            }
        } catch(error) {
            console.error(`Error initializing localStorage for ${table}:`, error);
            // If there's a parsing error, overwrite with default data.
            window.localStorage.setItem(`tms_${table}`, JSON.stringify(defaultData));
            setData(defaultData);
        }
    }, [table, defaultData]);
    
    const saveData = (newData: T[]) => {
        try {
            setData(newData);
            window.localStorage.setItem(`tms_${table}`, JSON.stringify(newData));
        } catch (error) {
            console.error(error);
        }
    };

    const getAll = useCallback(() => {
        return data;
    }, [data]);

    const getById = useCallback((id: string) => {
        return data.find(item => item.id === id);
    }, [data]);

    const create = useCallback((item: Omit<T, 'id' | 'createdAt'>) => {
        const newItem = {
            ...item,
            id: Date.now().toString(36) + Math.random().toString(36).substr(2),
            createdAt: new Date().toISOString(),
        } as T;
        const updatedData = [...data, newItem];
        saveData(updatedData);
        const name = (newItem as any).name || (newItem as any).plate || (newItem as any).loadNumber || (newItem as any).description || `ID: ${newItem.id}`;
        logAudit('create', table, newItem.id, `Oluşturuldu: ${name}`);
        return newItem;
    }, [data, table]);

    const update = useCallback((id: string, updates: Partial<T>) => {
        const oldItem = data.find(item => item.id === id);
        const updatedData = data.map(item =>
            item.id === id ? { ...item, ...updates, updatedAt: new Date().toISOString() } : item
        );
        saveData(updatedData);

        const changedFields = Object.keys(updates).filter(key => key !== 'updatedAt' && oldItem && (oldItem as any)[key] !== (updates as any)[key]);
        if (changedFields.length > 0) {
            const name = (updates as any).name || (updates as any).plate || (oldItem as any)?.name || (oldItem as any)?.plate || `ID: ${id}`;
            const details = changedFields.map(key => {
                const oldValue = (oldItem as any)[key] ?? 'boş';
                const newValue = (updates as any)[key] ?? 'boş';
                return `${key}: '${oldValue}' -> '${newValue}'`;
            }).join(', ');
            logAudit('update', table, id, `Güncellendi: ${name} (${details})`);
        }
        return updatedData.find(i => i.id === id) || null;
    }, [data, table]);
    
    const upsert = useCallback((item: Partial<T> & { id?: string }) => {
        if (item.id && getById(item.id)) {
            return update(item.id, item);
        } else {
            // This is a type assertion because create expects a more specific type
            return create(item as Omit<T, 'id' | 'createdAt'>);
        }
    }, [getById, update, create]);

    const remove = useCallback((id: string) => {
        const itemToRemove = data.find(item => item.id === id);
        const updatedData = data.filter(item => item.id !== id);
        saveData(updatedData);

        if(itemToRemove) {
            const name = (itemToRemove as any).name || (itemToRemove as any).plate || (itemToRemove as any).loadNumber || (itemToRemove as any).description || `ID: ${id}`;
            logAudit('delete', table, id, `Silindi: ${name}`);
        }
        return true;
    }, [data, table]);

    return { data, getAll, getById, create, update, upsert, remove };
};

export default useLocalStorage;
