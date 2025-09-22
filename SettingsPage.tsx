import React, { useState, useContext, useEffect, useMemo } from 'react';
import type { Settings, User, Role, Permission, BaseEntity, ExpenseCategory, Expense, Supplier } from '../types';
import { AppContext } from '../contexts/AppContext';
import { AuthContext } from '../contexts/AuthContext';
import useLocalStorage from '../hooks/useLocalStorage';
import { 
    defaultUsers, 
    defaultRoles,
    defaultCustomers,
    defaultSuppliers,
    defaultShippers,
    defaultPersonnel,
    defaultVehicles,
    defaultLoads,
    defaultInvoices,
    defaultExpenses,
    defaultMaintenanceLogs,
    defaultShifts,
    defaultDocuments,
    defaultFinancialAccounts,
    defaultTransactions,
    defaultFuelLogs,
    defaultPersonnelPayments,
    defaultExpenseCategories
} from '../demoData';

import Card, { CardHeader, CardTitle, CardBody } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Badge from '../components/ui/Badge';
import { PlusIcon, EditIcon, TrashIcon, AlertTriangleIcon } from '../components/icons';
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
                    permissions: defaultRole?.permissions || []
                });
            }
        }
    }, [userToEdit, isOpen, roles]);
    
    // When role changes, update permissions to match the new role's template
    useEffect(() => {
        // Do not run on initial load when formData is being set
        if (!formData.roleId || !isOpen) return;
        
        const role = roles.find(r => r.id === formData.roleId);
        if (role) {
            // Check if it's a genuine role change, not just part of the initial data load
            const currentPermsString = JSON.stringify(formData.permissions?.sort());
            const rolePermsString = JSON.stringify(role.permissions.sort());
            
            // This logic is tricky. Let's simplify: always reset permissions when role changes.
            // The user can then re-customize.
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
                        <div className="space-y-4 max-w-2xl mx-auto">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input label="Ad Soyad" name="name" value={formData.name || ''} onChange={handleChange} required />
                                <Input label="E-posta" name="email" type="email" value={formData.email || ''} onChange={handleChange} required />
                                <Input label="Kullanıcı Adı" name="username" value={formData.username || ''} onChange={handleChange} required />
                                <Select label="Rol" name="roleId" value={formData.roleId || ''} onChange={handleChange}>
                                    {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
                                </Select>
                                <Input
                                    label="Şifre"
                                    name="password"
                                    type="password"
                                    onChange={handleChange}
                                    placeholder={userToEdit ? 'Değiştirmek için doldurun' : ''}
                                    required={!userToEdit}
                                    containerClassName="md:col-span-2"
                                />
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

    const handleDelete = (id: string, userToDelete: User) => {
        const userRole = roles.find(r => r.id === userToDelete.roleId);
        if (userRole?.name === 'Süper Admin') {
            showToast('Süper Admin kullanıcısı silinemez.', 'error');
            return;
        }
        if (id === loggedInUser?.id) {
            showToast('Kendi hesabınızı silemezsiniz.', 'error');
            return;
        }
        if (window.confirm('Bu kullanıcıyı silmek istediğinizden emin misiniz?')) {
            remove(id);
            showToast('Kullanıcı başarıyla silindi.', 'success');
        }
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
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(user)}><EditIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" onClick={() => handleDelete(user.id, user)}><TrashIcon className="h-4 w-4 text-red-500" /></Button>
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

    const handleResetData = () => {
        if (window.confirm('TÜM UYGULAMA VERİLERİ SİLİNECEK VE DEMO VERİLERİ YÜKLENECEKTİR! Bu işlem geri alınamaz. Devam etmek istediğinizden emin misiniz?')) {
            // Find all keys with the app's prefix and remove them
            Object.keys(window.localStorage).forEach(key => {
                if (key.startsWith('tms_')) {
                    window.localStorage.removeItem(key);
                }
            });
            
            showToast('Veriler sıfırlandı. Uygulama yeniden başlatılıyor...', 'info');

            // Reload the application to re-initialize with demo data
            setTimeout(() => window.location.reload(), 1500);
        }
    };

    const handleLoadDemoData = () => {
        if (window.confirm('Mevcut verilerin üzerine demo verileri eklenecektir. Bu işlem mevcut verilerinizi silmez, sadece üzerine ekleme yapar. Devam etmek istiyor musunuz?')) {
            const demoDataSets: { key: string; data: BaseEntity[] }[] = [
                { key: 'users', data: defaultUsers },
                { key: 'roles', data: defaultRoles },
                { key: 'customers', data: defaultCustomers },
                { key: 'suppliers', data: defaultSuppliers },
                { key: 'shippers', data: defaultShippers },
                { key: 'personnel', data: defaultPersonnel },
                { key: 'vehicles', data: defaultVehicles },
                { key: 'loads', data: defaultLoads },
                { key: 'invoices', data: defaultInvoices },
                { key: 'expenses', data: defaultExpenses },
                { key: 'maintenance_logs', data: defaultMaintenanceLogs },
                { key: 'shifts', data: defaultShifts },
                { key: 'documents', data: defaultDocuments },
                { key: 'financialAccounts', data: defaultFinancialAccounts },
                { key: 'transactions', data: defaultTransactions },
                { key: 'fuelLogs', data: defaultFuelLogs },
                { key: 'personnelPayments', data: defaultPersonnelPayments },
            ];
    
            try {
                demoDataSets.forEach(dataSet => {
                    const storageKey = `tms_${dataSet.key}`;
                    const existingDataJson = window.localStorage.getItem(storageKey);
                    const existingData: BaseEntity[] = existingDataJson ? JSON.parse(existingDataJson) : [];
                    
                    const existingIds = new Set(existingData.map(item => item.id));
                    const newDataToAdd = dataSet.data.filter(item => !existingIds.has(item.id));
                    
                    if (newDataToAdd.length > 0) {
                        const mergedData = [...existingData, ...newDataToAdd];
                        window.localStorage.setItem(storageKey, JSON.stringify(mergedData));
                    }
                });
                
                showToast('Demo verileri eklendi. Uygulama yeniden başlatılıyor...', 'success');
                setTimeout(() => window.location.reload(), 1500);
    
            } catch (error) {
                console.error("Error loading demo data:", error);
                showToast('Demo verileri yüklenirken bir hata oluştu.', 'error');
            }
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Veri Yönetimi</CardTitle>
            </CardHeader>
            <CardBody className="space-y-6">
                 <p className="text-sm text-gray-600 dark:text-gray-400">
                    Bu bölüm, uygulama verilerini yönetmenizi sağlar. Lütfen işlemleri dikkatli bir şekilde yapın.
                </p>

                <div className="p-4 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                    <h4 className="font-semibold text-gray-800 dark:text-gray-200">
                        Demo Veri Yükleyici
                    </h4>
                    <p className="mt-2 text-sm text-gray-700 dark:text-gray-400">
                        Uygulamanın demo verilerini mevcut verilerinize ekler. Bu işlem var olan kayıtlarınızı silmez, sadece eksik olan demo kayıtlarını ekler. Uygulamayı test etmek veya boş bir kurulumu doldurmak için kullanışlıdır.
                    </p>
                    <Button variant="secondary" className="mt-4" onClick={handleLoadDemoData}>
                        Demo Verileri Ekle
                    </Button>
                </div>

                <div className="p-4 border border-red-300 dark:border-red-700 rounded-lg bg-red-50 dark:bg-red-900/20">
                    <h4 className="flex items-center font-semibold text-red-800 dark:text-red-300">
                        <AlertTriangleIcon className="h-5 w-5 mr-2" />
                        Tehlikeli Alan
                    </h4>
                    <p className="mt-2 text-sm text-red-700 dark:text-red-400">
                        Aşağıdaki düğme, tüm yükleri, müşterileri, ayarları ve diğer kayıtları kalıcı olarak silecek ve uygulamayı ilk kurulumdaki demo verileriyle yeniden başlatacaktır.
                    </p>
                    <Button variant="danger" className="mt-4" onClick={handleResetData}>
                        Tüm Verileri Sıfırla ve Yeniden Başlat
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


const SettingsPage: React.FC = () => {
    const { user } = useContext(AuthContext);
    
    const canViewCompanySettings = user?.permissions.includes('settings:company');
    const canViewUserSettings = user?.permissions.includes('settings:users');
    const canViewOperationalSettings = user?.permissions.includes('settings:company');
    const canViewDataManagement = user?.role.name === 'Süper Admin';

    const tabs = useMemo(() => [
        { id: 'company', label: 'Şirket & Görsel', condition: canViewCompanySettings },
        { id: 'users', label: 'Kullanıcı & Roller', condition: canViewUserSettings },
        { id: 'operational', label: 'Operasyonel Ayarlar', condition: canViewOperationalSettings },
        { id: 'data', label: 'Veri Yönetimi', condition: canViewDataManagement },
    ].filter(tab => tab.condition), [canViewCompanySettings, canViewUserSettings, canViewOperationalSettings, canViewDataManagement]);
    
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
            </div>
        </div>
    );
};

export default SettingsPage;