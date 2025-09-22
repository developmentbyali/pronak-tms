import React, { useState, useContext, useEffect, useMemo, useCallback } from 'react';
import type { Settings, User, Role, Permission, BaseEntity, ExpenseCategory, Expense, Supplier, AuditLog } from '../types';
import { AppContext } from '../contexts/AppContext';
import { AuthContext } from '../contexts/AuthContext';
import useLocalStorage from '../hooks/useLocalStorage';
import { 
    defaultUsers, 
    defaultRoles,
    defaultExpenseCategories
} from '../demoData';
import { USER_STATUSES, USER_STATUS_COLORS } from '../constants';
import Card, { CardHeader, CardTitle, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import { PlusIcon, EditIcon, TrashIcon, AlertTriangleIcon, UploadCloudIcon, DownloadIcon, ChevronsUpDownIcon, ArrowUpIcon, ArrowDownIcon } from '../components/icons';
import Textarea from '../components/ui/Textarea';

type PermissionAction = 'view' | 'create' | 'edit' | 'delete';
interface PermissionModule {
    id: string;
    label: string;
    hasView: boolean;
    hasCUD: boolean; // Create, Update, Delete
}

// Defines the structure for the permission editor UI
const PERMISSION_MODULES: PermissionModule[] = [
    { id: 'loads', label: 'Yük Yönetimi', hasView: true, hasCUD: true },
    { id: 'customers', label: 'Müşteri Yönetimi', hasView: true, hasCUD: true },
    { id: 'drivers', label: 'Şoför Yönetimi', hasView: true, hasCUD: true },
    { id: 'vehicles', label: 'Araç Yönetimi', hasView: true, hasCUD: true },
    { id: 'trailers', label: 'Dorse Yönetimi', hasView: true, hasCUD: true },
    { id: 'invoices', label: 'Fatura Yönetimi', hasView: true, hasCUD: true },
    { id: 'expenses', label: 'Masraf Yönetimi', hasView: true, hasCUD: true },
    { id: 'maintenance', label: 'Bakım Yönetimi', hasView: true, hasCUD: true },
    { id: 'shifts', label: 'Vardiya Yönetimi', hasView: true, hasCUD: true },
    { id: 'documents', label: 'Evrak Yönetimi', hasView: true, hasCUD: true },
];

const OTHER_PERMISSIONS: { id: Permission, label: string, group: string }[] = [
    { id: 'dashboard:view', label: 'Dashboard Görüntüleme', group: 'Genel' },
    { id: 'analytics:view', label: 'Analizleri Görüntüleme', group: 'Genel' },
    { id: 'crm:view', label: 'CRM Görüntüleme', group: 'Genel' },
    { id: 'settings:company', label: 'Şirket Ayarlarını Yönetme', group: 'Yönetim' },
    { id: 'settings:users', label: 'Kullanıcıları Yönetme', group: 'Yönetim' },
];


const CompanySettings: React.FC = () => {
    const { settings, saveSettings, showToast } = useContext(AppContext);
    const [formData, setFormData] = useState<Settings>({
        id: '',
        createdAt: '',
        companyName: '',
        companyLogo: '',
        logoSizeMode: 'contain',
        logoHeight: 40,
        primaryColor: '#3b82f6',
        companyVKN: '',
        companyPhone: '',
        companyEmail: '',
    });

    useEffect(() => {
        if (settings) {
            setFormData(settings);
        }
    }, [settings]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const target = e.target as HTMLInputElement;
        setFormData(prev => ({ 
            ...prev, 
            [name]: type === 'number' ? (value ? Number(value) : '') : value 
        }));
    };

    const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: checked ? 'fullWidth' : 'contain'
        }));
    };

    const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 1024 * 1024) { // 1MB limit
                showToast('Logo boyutu 1MB\'dan büyük olamaz.', 'error');
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, companyLogo: reader.result as string }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveLogo = () => {
        setFormData(prev => ({ ...prev, companyLogo: '🚚' })); // Reset to default emoji
    };


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        saveSettings(formData);
        showToast('Ayarlar başarıyla kaydedildi.', 'success');
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Şirket Bilgileri</CardTitle>
            </CardHeader>
            <CardBody>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <Input label="Şirket Adı" name="companyName" value={formData.companyName} onChange={handleChange} required />
                         <Input label="VKN" name="companyVKN" value={formData.companyVKN} onChange={handleChange} />
                         <Input label="Telefon" name="companyPhone" type="tel" value={formData.companyPhone} onChange={handleChange} />
                         <Input label="E-posta" name="companyEmail" type="email" value={formData.companyEmail} onChange={handleChange} />
                    </div>
                    
                    <div className="border-t dark:border-gray-700 pt-6 space-y-6">
                        <h3 className="text-md font-semibold text-gray-900 dark:text-white">Görsel Ayarlar</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                             <div className="md:col-span-2">
                                 <label className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">Şirket Logosu</label>
                                 <div className="mt-1 flex items-center space-x-4">
                                     {formData.companyLogo && formData.companyLogo.startsWith('data:image') ? (
                                         <img src={formData.companyLogo} alt="Şirket Logosu" className="h-12 w-auto object-contain rounded-md bg-gray-100 dark:bg-gray-700 p-1 border dark:border-gray-600" />
                                     ) : (
                                         <div className="h-12 w-12 flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-md text-3xl">
                                             {formData.companyLogo || '🚚'}
                                         </div>
                                     )}
                                     <div>
                                         <input type="file" id="logo-upload" className="hidden" accept="image/png, image/jpeg, image/svg+xml" onChange={handleLogoChange} />
                                         <Button type="button" variant="secondary" onClick={() => document.getElementById('logo-upload')?.click()}>
                                             Değiştir
                                         </Button>
                                         {formData.companyLogo && formData.companyLogo.startsWith('data:image') && (
                                             <Button type="button" variant="ghost" onClick={handleRemoveLogo} className="ml-2">
                                                Kaldır
                                            </Button>
                                         )}
                                     </div>
                                 </div>
                                 <p className="mt-2 text-xs text-gray-500">Önerilen: Yatay logo. Maksimum boyut: 1MB.</p>
                                 <div className="mt-4">
                                    <label className="flex items-center space-x-3">
                                        <input
                                            type="checkbox"
                                            name="logoSizeMode"
                                            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                            checked={formData.logoSizeMode === 'fullWidth'}
                                            onChange={handleCheckboxChange}
                                        />
                                        <span className="text-sm text-gray-700 dark:text-gray-300">Logoyu tam genişlikte göster</span>
                                    </label>
                                    <p className="mt-1 text-xs text-gray-500">İşaretlendiğinde logo, kenar çubuğunun genişliğine sığacak şekilde ayarlanır.</p>
                                </div>
                             </div>
                             <Input label="Menü Logo Yüksekliği (px)" name="logoHeight" type="number" value={formData.logoHeight || ''} onChange={handleChange} />

                             <div>
                                 <label htmlFor="primaryColor" className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">Ana Sistem Rengi</label>
                                 <div className="flex items-center gap-2">
                                     <input
                                         id="primaryColor"
                                         name="primaryColor"
                                         type="color"
                                         value={formData.primaryColor || '#3b82f6'}
                                         onChange={handleChange}
                                         className="p-0 h-10 w-12 block bg-white dark:bg-gray-700 border-none cursor-pointer rounded-md overflow-hidden"
                                     />
                                     <div className="relative w-full">
                                         <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">#</span>
                                        <Input
                                            name="primaryColor"
                                            value={formData.primaryColor?.substring(1) || '3b82f6'}
                                            onChange={e => handleChange({ ...e, target: { ...e.target, name: 'primaryColor', value: `#${e.target.value}` }})}
                                            className="pl-7"
                                            maxLength={6}
                                        />
                                     </div>
                                 </div>
                             </div>
                        </div>
                    </div>

                    <div className="pt-2 border-t dark:border-gray-700">
                        <Button type="submit">Ayarları Kaydet</Button>
                    </div>
                </form>
            </CardBody>
        </Card>
    );
};

// Helper to collect localStorage keys and post to server
const syncLocalStorageToServer = async (showToast: (m: string, t?: 'success'|'error'|'info') => void) => {
    try {
        const backup: Record<string, any> = {};
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('tms_')) {
                try {
                    backup[key] = JSON.parse(localStorage.getItem(key) || '[]');
                } catch (e) {
                    // fallback to raw string
                    backup[key] = localStorage.getItem(key);
                }
            }
        }

        const res = await fetch('http://localhost:4000/api/backup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(backup),
        });
        const json = await res.json();
        if (res.ok && json.ok) {
            showToast('Veriler başarıyla sunucuya aktarıldı.', 'success');
            return { ok: true, details: json };
        } else {
            console.error('Server import error', json);
            showToast('Sunucuya aktarma başarısız: ' + (json.error || res.statusText), 'error');
            return { ok: false, details: json };
        }
    } catch (err: any) {
        console.error('Sync error', err);
        showToast('Sunucuya bağlanırken hata oluştu. Sunucunun çalıştığından emin olun.', 'error');
        return { ok: false, error: String(err) };
    }
};

const PermissionCheckbox: React.FC<{ label: string, isChecked: boolean, onChange: (checked: boolean) => void }> = ({ label, isChecked, onChange }) => (
    <label className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
        <input
            type="checkbox"
            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            checked={isChecked}
            onChange={(e) => onChange(e.target.checked)}
        />
        <span>{label}</span>
    </label>
);

const PermissionEditor: React.FC<{
    selectedPermissions: Set<Permission>,
    onPermissionChange: (permission: Permission, checked: boolean) => void
}> = ({ selectedPermissions, onPermissionChange }) => {

    const otherPermsByGroup = OTHER_PERMISSIONS.reduce((acc, perm) => {
        if (!acc[perm.group]) {
            acc[perm.group] = [];
        }
        acc[perm.group].push(perm);
        return acc;
    }, {} as Record<string, typeof OTHER_PERMISSIONS>);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                {PERMISSION_MODULES.map(module => (
                    <div key={module.id} className="p-4 rounded-lg border bg-white dark:bg-gray-900 shadow-sm dark:border-gray-700">
                        <div className="flex justify-between items-center pb-2 border-b dark:border-gray-700">
                            <h5 className="font-semibold text-gray-800 dark:text-gray-200">{module.label}</h5>
                            {module.hasView && (
                                <PermissionCheckbox
                                    label="Görüntüleme"
                                    isChecked={selectedPermissions.has(`${module.id}:view` as Permission)}
                                    onChange={(checked) => onPermissionChange(`${module.id}:view` as Permission, checked)}
                                />
                            )}
                        </div>
                        {module.hasCUD && (
                            <div className="flex items-center space-x-4 pt-3">
                                <PermissionCheckbox
                                    label="Oluşturma"
                                    isChecked={selectedPermissions.has(`${module.id}:create` as Permission)}
                                    onChange={(checked) => onPermissionChange(`${module.id}:create` as Permission, checked)}
                                />
                                <PermissionCheckbox
                                    label="Düzenleme"
                                    isChecked={selectedPermissions.has(`${module.id}:edit` as Permission)}
                                    onChange={(checked) => onPermissionChange(`${module.id}:edit` as Permission, checked)}
                                />
                                <PermissionCheckbox
                                    label="Silme"
                                    isChecked={selectedPermissions.has(`${module.id}:delete` as Permission)}
                                    onChange={(checked) => onPermissionChange(`${module.id}:delete` as Permission, checked)}
                                />
                            </div>
                        )}
                    </div>
                ))}
            </div>

            <div className="space-y-4">
                {Object.entries(otherPermsByGroup).map(([group, perms]) => (
                     <div key={group} className="p-4 rounded-lg border bg-white dark:bg-gray-900 shadow-sm dark:border-gray-700">
                         <h5 className="font-semibold text-gray-800 dark:text-gray-200 pb-2 border-b dark:border-gray-700">{group}</h5>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 pt-3">
                            {perms.map(p => (
                                <PermissionCheckbox
                                    key={p.id}
                                    label={p.label}
                                    isChecked={selectedPermissions.has(p.id)}
                                    onChange={(checked) => onPermissionChange(p.id, checked)}
                                />
                            ))}
                         </div>
                     </div>
                ))}
            </div>
        </div>
    );
};


const UserForm: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    userToEdit: User | null;
    onSave: (user: Partial<User>) => void;
    roles: Role[];
}> = ({ isOpen, onClose, userToEdit, onSave, roles }) => {
    const [formData, setFormData] = useState<Partial<User>>({ permissions: [] });
    const [activeTab, setActiveTab] = useState('info');

    useEffect(() => {
        if (isOpen) {
            setActiveTab('info');
            if (userToEdit) {
                setFormData(userToEdit);
            } else {
                const defaultRole = roles.find(r => r.name === 'Operasyon');
                setFormData({
                    roleId: defaultRole?.id,
                    permissions: defaultRole?.permissions || [],
                    status: 'Aktif'
                });
            }
        }
    }, [userToEdit, isOpen, roles]);
    
    useEffect(() => {
        if (!formData.roleId || !isOpen) return;
        
        const role = roles.find(r => r.id === formData.roleId);
        if (role) {
            setFormData(prev => ({ ...prev, permissions: role.permissions }));
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData.roleId]);


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePermissionChange = (permission: Permission, checked: boolean) => {
        setFormData(prev => {
            const newPermissions = new Set(prev.permissions);
            if (checked) {
                newPermissions.add(permission);
            } else {
                newPermissions.delete(permission);
            }
            return { ...prev, permissions: Array.from(newPermissions) };
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const dataToSave = { ...formData };
        if (dataToSave.password) {
            dataToSave.password = btoa(dataToSave.password);
        } else {
            delete dataToSave.password;
        }
        onSave(dataToSave);
    };
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={userToEdit ? 'Kullanıcı Düzenle' : 'Yeni Kullanıcı Ekle'} size="6xl">
             <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    <button
                        onClick={() => setActiveTab('info')}
                        className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${
                            activeTab === 'info'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-500'
                        }`}
                    >
                        Temel Bilgiler
                    </button>
                    <button
                        onClick={() => setActiveTab('permissions')}
                        className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${
                            activeTab === 'permissions'
                                ? 'border-primary-500 text-primary-600'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-500'
                        }`}
                    >
                        Yetkiler
                    </button>
                </nav>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="py-6 min-h-[50vh]">
                    {activeTab === 'info' && (
                        <div className="space-y-4 max-w-4xl mx-auto">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input label="Ad Soyad" name="name" value={formData.name || ''} onChange={handleChange} required />
                                <Input label="E-posta" name="email" type="email" value={formData.email || ''} onChange={handleChange} required />
                                <Input label="Kullanıcı Adı" name="username" value={formData.username || ''} onChange={handleChange} required />
                                <Input
                                    label="Şifre"
                                    name="password"
                                    type="password"
                                    onChange={handleChange}
                                    placeholder={userToEdit ? 'Değiştirmek için doldurun' : ''}
                                    required={!userToEdit}
                                />
                                <Select label="Rol" name="roleId" value={formData.roleId || ''} onChange={handleChange}>
                                    {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
                                </Select>
                                <Select label="Durum" name="status" value={formData.status || ''} onChange={handleChange}>
                                    {USER_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
                                </Select>
                            </div>
                        </div>
                    )}
                    {activeTab === 'permissions' && (
                        <div className="max-h-[60vh] overflow-y-auto pr-2">
                             <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                Rol seçimi, yetkiler için bir başlangıç şablonu oluşturur. Kullanıcıya özel yetkileri buradan değiştirebilirsiniz.
                            </p>
                             <PermissionEditor
                                selectedPermissions={new Set(formData.permissions)}
                                onPermissionChange={handlePermissionChange}
                             />
                        </div>
                    )}
                </div>
                <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

const UserManagement: React.FC = () => {
    const { user: loggedInUser } = useContext(AuthContext);
    const { data: users, create, update, remove } = useLocalStorage<User>('users', defaultUsers);
    const { data: roles } = useLocalStorage<Role>('roles', defaultRoles);
    const { showToast } = useContext(AppContext);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const openModal = (user: User | null = null) => {
        setSelectedUser(user);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedUser(null);
    };

    const handleSave = (userData: Partial<User>) => {
        if (selectedUser) {
            update(selectedUser.id, userData);
            showToast('Kullanıcı güncellendi.', 'success');
        } else {
            create(userData as Omit<User, 'id' | 'createdAt'>);
            showToast('Kullanıcı oluşturuldu.', 'success');
        }
        closeModal();
    };
    
    return (
         <Card>
            <CardHeader>
                <CardTitle>Kullanıcı Listesi</CardTitle>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Kullanıcı
                </Button>
            </CardHeader>
            <CardBody>
                <Table>
                    <Thead>
                        <Tr>
                            <Th>Ad Soyad</Th>
                            <Th>Kullanıcı Adı</Th>
                            <Th>E-posta</Th>
                            <Th>Rol</Th>
                            <Th>Durum</Th>
                            <Th>İşlemler</Th>
                        </Tr>
                    </Thead>
                    <Tbody>
                        {users.map(user => {
                            const role = roles.find(r => r.id === user.roleId);
                            return (
                                <Tr key={user.id}>
                                    <Td>{user.name}</Td>
                                    <Td>{user.username}</Td>
                                    <Td>{user.email}</Td>
                                    <Td>
                                        <Badge className={role?.name === 'Süper Admin' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'}>
                                            {role?.name || 'Bilinmiyor'}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <Badge className={USER_STATUS_COLORS[user.status] || 'bg-gray-100'}>
                                            {user.status}
                                        </Badge>
                                    </Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(user)}><EditIcon className="h-4 w-4" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            )
                        })}
                    </Tbody>
                </Table>
            </CardBody>
            <UserForm isOpen={isModalOpen} onClose={closeModal} userToEdit={selectedUser} onSave={handleSave} roles={roles} />
        </Card>
    );
};

const RoleForm: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    roleToEdit: Role | null;
    onSave: (role: Role) => void;
}> = ({ isOpen, onClose, roleToEdit, onSave }) => {
    const [name, setName] = useState('');
    const [selectedPermissions, setSelectedPermissions] = useState<Set<Permission>>(new Set());

    useEffect(() => {
        if (roleToEdit) {
            setName(roleToEdit.name);
            setSelectedPermissions(new Set(roleToEdit.permissions));
        }
    }, [roleToEdit, isOpen]);

    const handlePermissionChange = (permission: Permission, checked: boolean) => {
        setSelectedPermissions(prev => {
            const newSet = new Set(prev);
            if (checked) {
                newSet.add(permission);
            } else {
                newSet.delete(permission);
            }
            return newSet;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (roleToEdit) {
            onSave({ ...roleToEdit, name, permissions: Array.from(selectedPermissions) });
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Rolü Düzenle: ${roleToEdit?.name}`} size="6xl">
            <form onSubmit={handleSubmit}>
                <div className="py-6 max-h-[60vh] overflow-y-auto pr-2">
                    <div className="mb-6 max-w-sm">
                        <Input label="Rol Adı" value={name} onChange={e => setName(e.target.value)} required />
                    </div>
                    <PermissionEditor
                        selectedPermissions={selectedPermissions}
                        onPermissionChange={handlePermissionChange}
                    />
                </div>
                <div className="flex justify-end space-x-2 pt-4 border-t dark:border-gray-700">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Yetkileri Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};


const RoleManagement: React.FC = () => {
    const { data: roles, update } = useLocalStorage<Role>('roles', defaultRoles);
    const { showToast } = useContext(AppContext);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);

    const openModal = (role: Role) => {
        if (role.name === 'Süper Admin') {
            showToast('Süper Admin rolü düzenlenemez.', 'error');
            return;
        }
        setSelectedRole(role);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedRole(null);
    };

    const handleSave = (roleData: Role) => {
        update(roleData.id, roleData);
        showToast(`${roleData.name} rolü güncellendi.`, 'success');
        closeModal();
    };
    
    return (
         <Card>
            <CardHeader>
                <CardTitle>Rol Yetkileri Yönetimi</CardTitle>
            </CardHeader>
            <CardBody>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Kullanıcı rollerinin sahip olacağı yetkileri buradan düzenleyebilirsiniz. Yaptığınız değişiklikler, bu role sahip tüm kullanıcıları etkileyecektir.
                </p>
                <Table>
                    <Thead>
                        <Tr>
                            <Th>Rol Adı</Th>
                            <Th>Yetki Sayısı</Th>
                            <Th>İşlemler</Th>
                        </Tr>
                    </Thead>
                    <Tbody>
                        {roles.map(role => (
                            <Tr key={role.id}>
                                <Td className="font-medium">{role.name}</Td>
                                <Td>{role.permissions.length}</Td>
                                <Td>
                                    <Button 
                                        size="sm" 
                                        variant="ghost" 
                                        onClick={() => openModal(role)}
                                        disabled={role.name === 'Süper Admin'}
                                    >
                                        <EditIcon className="h-4 w-4 mr-2" />
                                        Yetkileri Düzenle
                                    </Button>
                                </Td>
                            </Tr>
                        ))}
                    </Tbody>
                </Table>
            </CardBody>
            <RoleForm isOpen={isModalOpen} onClose={closeModal} roleToEdit={selectedRole} onSave={handleSave} />
        </Card>
    );
};

const DataManagement: React.FC = () => {
    const { showToast } = useContext(AppContext);
    const [backups, setBackups] = useState<{ key: string; date: string; size: number }[]>([]);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const loadBackups = useCallback(() => {
        const backupList = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('tms_backup_')) {
                const date = key.replace('tms_backup_', '');
                const size = localStorage.getItem(key)?.length || 0;
                backupList.push({ key, date, size });
            }
        }
        setBackups(backupList.sort((a, b) => b.date.localeCompare(a.date)));
    }, []);

    const backupData = useCallback((isManual = false) => {
        try {
            const backup: { [key: string]: any } = {};
            const keysToBackup: string[] = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('tms_') && !key.startsWith('tms_backup_') && key !== 'tms_last_auto_backup_date') {
                    keysToBackup.push(key);
                }
            }

            keysToBackup.forEach(key => {
                try {
                    backup[key] = JSON.parse(localStorage.getItem(key)!);
                } catch (e) {
                    console.warn(`Could not parse key ${key} for backup, skipping.`);
                }
            });

            const now = new Date();
            const dateStr = now.toISOString().split('T')[0];
            const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
            const backupKey = `tms_backup_${dateStr}${isManual ? `_${timeStr}` : ''}`;
            
            localStorage.setItem(backupKey, JSON.stringify(backup));
            if (!isManual) {
                localStorage.setItem('tms_last_auto_backup_date', dateStr);
            }

            // Cleanup old automatic backups (keep last 7)
            const autoBackups = Object.keys(localStorage)
                .filter(key => key.startsWith('tms_backup_') && key.length === 'tms_backup_YYYY-MM-DD'.length)
                .sort()
                .reverse();
            
            if (autoBackups.length > 7) {
                autoBackups.slice(7).forEach(key => localStorage.removeItem(key));
            }
            
            return backupKey;
        } catch (error) {
            console.error("Backup failed:", error);
            showToast('Yedekleme sırasında bir hata oluştu.', 'error');
            return null;
        }
    }, [showToast]);

    useEffect(() => {
        loadBackups();
        const today = new Date().toISOString().split('T')[0];
        const lastBackupDate = localStorage.getItem('tms_last_auto_backup_date');
        if (lastBackupDate !== today) {
            backupData(false);
            loadBackups(); // Refresh list after auto-backup
        }
    }, [loadBackups, backupData]);

    const handleManualBackup = () => {
        const key = backupData(true);
        if (key) {
            showToast('Manuel yedekleme başarıyla oluşturuldu.', 'success');
            loadBackups();
        }
    };

    const handleDownload = (key: string) => {
        const data = localStorage.getItem(key);
        if (data) {
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `tms_pro_yedek_${key.replace('tms_backup_', '')}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    };
    
    const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') throw new Error("File could not be read.");
                const parsedBackup = JSON.parse(text);

                // Basic validation
                if (typeof parsedBackup !== 'object' || !Object.keys(parsedBackup).some(k => k.startsWith('tms_'))) {
                    throw new Error("Invalid backup file format.");
                }

                if (window.confirm('Yedekten geri yüklemek istediğinizden emin misiniz? MEVCUT TÜM VERİLERİNİZ SİLİNECEK ve bu yedekle değiştirilecektir. Bu işlem geri alınamaz.')) {
                    // Clear all current tms data
                    Object.keys(localStorage)
                        .filter(key => key.startsWith('tms_'))
                        .forEach(key => localStorage.removeItem(key));
                    
                    // Load data from backup
                    Object.keys(parsedBackup).forEach(key => {
                        localStorage.setItem(key, JSON.stringify(parsedBackup[key]));
                    });

                    showToast('Veriler yedekten geri yüklendi. Uygulama yeniden başlatılıyor...', 'success');
                    setTimeout(() => window.location.reload(), 1500);
                }
            } catch (error) {
                console.error("Restore failed:", error);
                showToast('Geçersiz yedek dosyası veya bir hata oluştu.', 'error');
            } finally {
                // Reset file input
                if(fileInputRef.current) fileInputRef.current.value = "";
            }
        };
        reader.readAsText(file);
    };


    const handleResetData = () => {
        if (window.confirm('TÜM UYGULAMA VERİLERİ SİLİNECEK! Bu işlem geri alınamaz. Devam etmek istediğinizden emin misiniz?')) {
            Object.keys(window.localStorage).forEach(key => {
                if (key.startsWith('tms_')) {
                    window.localStorage.removeItem(key);
                }
            });
            showToast('Veriler sıfırlandı. Uygulama yeniden başlatılıyor...', 'info');
            setTimeout(() => window.location.reload(), 1500);
        }
    };

    return (
        <Card>
            <CardHeader><CardTitle>Yedekleme ve Geri Yükleme</CardTitle></CardHeader>
            <CardBody className="space-y-6">
                <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-800/50">
                    <h4 className="font-semibold text-gray-800 dark:text-gray-200">Otomatik Yedekler</h4>
                    <p className="mt-2 text-sm text-gray-700 dark:text-gray-400">
                        Sistem her gün otomatik olarak yedek alır. Son 7 günlük yedekler burada listelenir.
                    </p>
                    <div className="mt-4 flex gap-4">
                        <Button onClick={handleManualBackup}>
                            <PlusIcon className="h-4 w-4 mr-2" />
                            Şimdi Manuel Yedek Al
                        </Button>
                        <Button onClick={async () => { await syncLocalStorageToServer(showToast); }} variant="primary">
                            <UploadCloudIcon className="h-4 w-4 mr-2" />
                            Sunucuya Senkronize Et
                        </Button>
                    </div>
                     <div className="mt-4 max-h-64 overflow-y-auto">
                         <Table>
                             <Thead><Tr><Th>Tarih</Th><Th>Boyut</Th><Th className="text-right">İşlemler</Th></Tr></Thead>
                             <Tbody>
                                 {backups.map(backup => (
                                     <Tr key={backup.key}>
                                         <Td className="font-mono text-sm">{backup.date}</Td>
                                         <Td>{(backup.size / 1024).toFixed(2)} KB</Td>
                                         <Td className="text-right">
                                             <Button variant="ghost" size="sm" onClick={() => handleDownload(backup.key)}>
                                                 <DownloadIcon className="h-4 w-4 mr-1"/>
                                                 İndir
                                             </Button>
                                         </Td>
                                     </Tr>
                                 ))}
                             </Tbody>
                         </Table>
                     </div>
                </div>

                 <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-800/50">
                    <h4 className="font-semibold text-gray-800 dark:text-gray-200">
                        Yedekten Geri Yükle
                    </h4>
                    <p className="mt-2 text-sm text-gray-700 dark:text-gray-400">
                        Daha önce indirdiğiniz bir yedek dosyasını (.json) seçerek tüm verileri geri yükleyebilirsiniz. Bu işlem mevcut tüm verilerin üzerine yazacaktır.
                    </p>
                    <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleRestore} />
                    <Button variant="secondary" className="mt-4" onClick={() => fileInputRef.current?.click()}>
                        <UploadCloudIcon className="h-4 w-4 mr-2" />
                        Yedek Dosyası Seç ve Geri Yükle
                    </Button>
                </div>


                <div className="p-4 border border-red-300 dark:border-red-700 rounded-lg bg-red-50 dark:bg-red-900/20">
                    <h4 className="flex items-center font-semibold text-red-800 dark:text-red-300">
                        <AlertTriangleIcon className="h-5 w-5 mr-2" />
                        Tehlikeli Alan
                    </h4>
                    <p className="mt-2 text-sm text-red-700 dark:text-red-400">
                        Aşağıdaki düğme, tüm yükleri, müşterileri, ayarları ve diğer kayıtları kalıcı olarak silecek ve uygulamayı ilk kurulumdaki boş haline getirecektir.
                    </p>
                    <Button variant="danger" className="mt-4" onClick={handleResetData}>
                        Tüm Verileri Sıfırla
                    </Button>
                </div>
            </CardBody>
        </Card>
    );
};

const ExpenseCategoryManagement: React.FC = () => {
    const { data: categories, create, update, remove } = useLocalStorage<ExpenseCategory>('expenseCategories', defaultExpenseCategories);
    const { data: expenses } = useLocalStorage<Expense>('expenses');
    const { data: suppliers } = useLocalStorage<Supplier>('suppliers');
    const { showToast } = useContext(AppContext);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [categoryToEdit, setCategoryToEdit] = useState<ExpenseCategory | null>(null);
    const [categoryName, setCategoryName] = useState('');

    const openModal = (category: ExpenseCategory | null = null) => {
        setCategoryToEdit(category);
        setCategoryName(category ? category.name : '');
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setCategoryToEdit(null);
        setCategoryName('');
    };

    const handleSave = () => {
        if (!categoryName.trim()) {
            showToast('Kategori adı boş olamaz.', 'error');
            return;
        }

        if (categoryToEdit) {
            update(categoryToEdit.id, { ...categoryToEdit, name: categoryName });
            showToast('Kategori güncellendi.', 'success');
        } else {
            create({ name: categoryName } as any);
            showToast('Kategori eklendi.', 'success');
        }
        closeModal();
    };

    const handleDelete = (category: ExpenseCategory) => {
        const usedExpense = expenses.find(e => e.expenseCategoryId === category.id);
        if (usedExpense) {
            showToast(`'${category.name}' kategorisi, bir masraf kaydında (${usedExpense.description}) kullanıldığı için silinemez.`, 'error');
            return;
        }
        
        const usedSupplier = suppliers.find(s => s.expenseCategoryId === category.id);
        if (usedSupplier) {
            showToast(`'${category.name}' kategorisi, '${usedSupplier.name}' tedarikçisine atandığı için silinemez.`, 'error');
            return;
        }

        if (window.confirm(`'${category.name}' kategorisini silmek istediğinizden emin misiniz?`)) {
            remove(category.id);
            showToast('Kategori silindi.', 'success');
        }
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
                Sistem genelinde kullanılacak gider kategorilerini yönetin. Bir kategori masraf veya tedarikçi kayıtlarında kullanılıyorsa, veri bütünlüğünü korumak amacıyla silinemez.
            </p>
            <div className="flex justify-end">
                <Button onClick={() => openModal()}><PlusIcon className="h-5 w-5 mr-2" />Yeni Kategori Ekle</Button>
            </div>
            <Table>
                <Thead>
                    <Tr>
                        <Th>Kategori Adı</Th>
                        <Th className="text-right">İşlemler</Th>
                    </Tr>
                </Thead>
                <Tbody>
                    {categories.map(cat => (
                        <Tr key={cat.id}>
                            <Td>{cat.name}</Td>
                            <Td className="text-right">
                                <div className="flex justify-end space-x-2">
                                    <Button size="icon" variant="ghost" onClick={() => openModal(cat)}><EditIcon className="h-4 w-4" /></Button>
                                    <Button size="icon" variant="ghost" onClick={() => handleDelete(cat)}><TrashIcon className="h-4 w-4 text-red-500" /></Button>
                                </div>
                            </Td>
                        </Tr>
                    ))}
                </Tbody>
            </Table>

            <Modal isOpen={isModalOpen} onClose={closeModal} title={categoryToEdit ? 'Kategoriyi Düzenle' : 'Yeni Kategori Ekle'}>
                <div className="space-y-4">
                    <Input
                        label="Kategori Adı"
                        value={categoryName}
                        onChange={(e) => setCategoryName(e.target.value)}
                        required
                    />
                    <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="secondary" onClick={closeModal}>İptal</Button>
                        <Button type="button" onClick={handleSave}>Kaydet</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

const ShipperConfirmationRulesSettings: React.FC = () => {
    const { settings, saveSettings, showToast } = useContext(AppContext);
    const [rules, setRules] = useState('');

    useEffect(() => {
        if (settings) {
            setRules(settings.shipperConfirmationRules || '');
        }
    }, [settings]);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (settings) {
            saveSettings({ ...settings, shipperConfirmationRules: rules });
            showToast('Teyit formu kuralları kaydedildi.', 'success');
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Nakliyeci Teyit Formu Kuralları</CardTitle>
            </CardHeader>
            <CardBody>
                <form onSubmit={handleSave}>
                    <Textarea
                        label="Yük Teyit Formu'nda yer alacak kurallar"
                        name="shipperConfirmationRules"
                        value={rules}
                        onChange={(e) => setRules(e.target.value)}
                        rows={10}
                    />
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                        Bu metin, nakliyeciler için oluşturulan Yük Teyit Formu'nun alt kısmında görünecektir. Her kuralı yeni bir satıra yazın.
                    </p>
                    <div className="pt-4 mt-4 border-t dark:border-gray-700">
                        <Button type="submit">Kuralları Kaydet</Button>
                    </div>
                </form>
            </CardBody>
        </Card>
    );
};

const OperationalSettings: React.FC = () => {
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader><CardTitle>Gider Kategorileri Yönetimi</CardTitle></CardHeader>
                <CardBody><ExpenseCategoryManagement /></CardBody>
            </Card>
            <ShipperConfirmationRulesSettings />
        </div>
    );
};

const AuditLogTab: React.FC = () => {
    const { data: auditLogs } = useLocalStorage<AuditLog>('audit_logs', []);
    const { data: users } = useLocalStorage<User>('users', []);
    const [page, setPage] = useState(1);
    const LOGS_PER_PAGE = 50;


    // State for filters
    const [filters, setFilters] = useState({
        userId: '',
        action: '',
        entityType: '',
        startDate: '',
        endDate: '',
        details: '',
    });
    // State for sorting
    const [sortConfig, setSortConfig] = useState<{ key: keyof AuditLog; direction: 'ascending' | 'descending' }>({ key: 'timestamp', direction: 'descending' });

    const userMap = useMemo(() => new Map(users.map(u => [u.id, u.name])), [users]);

    const filteredLogs = useMemo(() => {
        let logs = [...auditLogs];
        // Apply filters...
        if (filters.userId) logs = logs.filter(l => l.userId === filters.userId);
        if (filters.action) logs = logs.filter(l => l.action === filters.action);
        if (filters.entityType) logs = logs.filter(l => l.entityType.toLowerCase().includes(filters.entityType.toLowerCase()));
        if (filters.details) logs = logs.filter(l => l.details.toLowerCase().includes(filters.details.toLowerCase()));
        if (filters.startDate) logs = logs.filter(l => new Date(l.timestamp) >= new Date(filters.startDate));
        if (filters.endDate) {
            const endDate = new Date(filters.endDate);
            endDate.setHours(23, 59, 59, 999);
            logs = logs.filter(l => new Date(l.timestamp) <= endDate);
        }
        
        // Apply sorting...
        logs.sort((a, b) => {
            const valA = a[sortConfig.key] ?? '';
            const valB = b[sortConfig.key] ?? '';
            if (valA < valB) {
                return sortConfig.direction === 'ascending' ? -1 : 1;
            }
            if (valA > valB) {
                return sortConfig.direction === 'ascending' ? 1 : -1;
            }
            return 0;
        });

        return logs;
    }, [auditLogs, filters, sortConfig]);

    const paginatedLogs = useMemo(() => {
        return filteredLogs.slice(0, page * LOGS_PER_PAGE);
    }, [filteredLogs, page]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
        setPage(1); // Reset page on filter change
    };
    
    const clearFilters = () => {
        setFilters({ userId: '', action: '', entityType: '', startDate: '', endDate: '', details: '' });
        setPage(1);
    };

    const requestSort = (key: keyof AuditLog) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'descending' ? 'ascending' : 'descending'
        }));
    };
    
    const SortableTh: React.FC<{ children: React.ReactNode, sortKey: keyof AuditLog }> = ({ children, sortKey }) => {
        const isSorted = sortConfig.key === sortKey;
        return <Th>
            <button onClick={() => requestSort(sortKey)} className="flex items-center gap-2 group">
                {children}
                <span className="opacity-50 group-hover:opacity-100">
                    {isSorted ? (sortConfig.direction === 'ascending' ? <ArrowUpIcon className="h-4 w-4" /> : <ArrowDownIcon className="h-4 w-4" />) : <ChevronsUpDownIcon className="h-4 w-4" />}
                </span>
            </button>
        </Th>;
    };

    return (
        <Card>
            <CardBody>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
                    <Input name="details" placeholder="Detaylarda ara..." value={filters.details} onChange={handleFilterChange}/>
                    <Select name="userId" value={filters.userId} onChange={handleFilterChange}>
                        <option value="">Tüm Kullanıcılar</option>
                        {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </Select>
                    <Select name="action" value={filters.action} onChange={handleFilterChange}>
                        <option value="">Tüm Eylemler</option>
                        <option value="create">Oluşturma</option>
                        <option value="update">Güncelleme</option>
                        <option value="delete">Silme</option>
                    </Select>
                    <Input name="entityType" placeholder="Varlık tipinde ara..." value={filters.entityType} onChange={handleFilterChange}/>
                    <Input name="startDate" type="date" value={filters.startDate} onChange={handleFilterChange}/>
                    <Input name="endDate" type="date" value={filters.endDate} onChange={handleFilterChange}/>
                    <div className="lg:col-start-4">
                        <Button variant="secondary" onClick={clearFilters} className="w-full">Filtreleri Temizle</Button>
                    </div>
                </div>
                <Table>
                    <Thead><Tr>
                        <SortableTh sortKey="timestamp">Zaman Damgası</SortableTh>
                        <Th>Kullanıcı</Th>
                        <SortableTh sortKey="action">Eylem</SortableTh>
                        <SortableTh sortKey="entityType">Varlık Tipi</SortableTh>
                        <Th>Detaylar</Th>
                    </Tr></Thead>
                    <Tbody>
                        {paginatedLogs.map(log => (
                            <Tr key={log.id}>
                                <Td className="text-xs whitespace-nowrap">{new Date(log.timestamp).toLocaleString('tr-TR')}</Td>
                                <Td>{userMap.get(log.userId) || log.userId}</Td>
                                <Td><Badge>{log.action}</Badge></Td>
                                <Td className="capitalize">{log.entityType}</Td>
                                <Td className="text-xs max-w-lg break-words">{log.details}</Td>
                            </Tr>
                        ))}
                    </Tbody>
                </Table>
                {paginatedLogs.length < filteredLogs.length && (
                    <CardFooter className="text-center">
                        <Button variant="secondary" onClick={() => setPage(p => p + 1)}>
                            Daha Fazla Yükle ({paginatedLogs.length} / {filteredLogs.length})
                        </Button>
                    </CardFooter>
                )}
            </CardBody>
        </Card>
    );
};


const SettingsPage: React.FC = () => {
    const { user } = useContext(AuthContext);
    
    const canViewCompanySettings = user?.permissions.includes('settings:company');
    const canViewUserSettings = user?.permissions.includes('settings:users');
    const canViewOperationalSettings = user?.permissions.includes('settings:company');
    const canViewDataManagement = user?.role.name === 'Süper Admin';
    const canViewAuditLogs = user?.role.name === 'Süper Admin';

    const tabs = useMemo(() => [
        { id: 'company', label: 'Şirket & Görsel', condition: canViewCompanySettings },
        { id: 'users', label: 'Kullanıcı & Roller', condition: canViewUserSettings },
        { id: 'operational', label: 'Operasyonel Ayarlar', condition: canViewOperationalSettings },
        { id: 'data', label: 'Veri Yönetimi', condition: canViewDataManagement },
        { id: 'audit', label: 'Denetim Kayıtları', condition: canViewAuditLogs },
    ].filter(tab => tab.condition), [canViewCompanySettings, canViewUserSettings, canViewOperationalSettings, canViewDataManagement, canViewAuditLogs]);
    
    const [activeTab, setActiveTab] = useState(tabs[0]?.id || '');

    useEffect(() => {
        if (tabs.length > 0 && !tabs.find(t => t.id === activeTab)) {
            setActiveTab(tabs[0].id);
        }
    }, [tabs, activeTab]);

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Sistem Ayarları</h1>
            
            <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                                activeTab === tab.id
                                    ? 'border-primary-500 text-primary-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-500'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            <div>
                {activeTab === 'company' && <CompanySettings />}
                {activeTab === 'users' && (
                    <div className="space-y-6">
                        <UserManagement />
                        <RoleManagement />
                    </div>
                )}
                {activeTab === 'operational' && <OperationalSettings />}
                {activeTab === 'data' && <DataManagement />}
                {activeTab === 'audit' && <AuditLogTab />}
            </div>
        </div>
    );
};

export default SettingsPage;