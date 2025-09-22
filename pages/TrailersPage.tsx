






import React, { useState, useContext } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import type { Vehicle as Trailer } from '../types';
import { AppContext } from '../contexts/AppContext';
import { defaultVehicles } from '../demoData';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import Card, { CardBody } from '../components/ui/Card';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table';
import Input from '../components/ui/Input';
import { PlusIcon, EditIcon, TrashIcon } from '../components/icons';

const TrailersPage: React.FC = () => {
    const { data: allVehicles, create, update, remove } = useLocalStorage<Trailer>('vehicles', defaultVehicles);
    const trailers = allVehicles.filter(v => v.type === 'Dorse');

    const { showToast } = useContext(AppContext);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTrailer, setSelectedTrailer] = useState<Trailer | null>(null);

    const openModal = (trailer: Trailer | null = null) => {
        setSelectedTrailer(trailer);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedTrailer(null);
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Bu dorseyi silmek istediğinizden emin misiniz?')) {
            remove(id);
            showToast('Dorse başarıyla silindi.', 'success');
        }
    };
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Dorse Yönetimi</h1>
                <Button onClick={() => openModal()}>
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Yeni Dorse
                </Button>
            </div>

            <Card>
                <CardBody>
                    <Table>
                        <Thead>
                            <Tr>
                                <Th>Plaka</Th>
                                <Th>Tip</Th>
                                <Th>Kapasite (Ton)</Th>
                                <Th>İşlemler</Th>
                            </Tr>
                        </Thead>
                        <Tbody>
                            {trailers.map(trailer => (
                                <Tr key={trailer.id}>
                                    <Td>{trailer.plate}</Td>
                                    <Td>{trailer.subtype}</Td>
                                    <Td>{trailer.capacity}</Td>
                                    <Td>
                                        <div className="flex space-x-2">
                                            <Button size="icon" variant="ghost" onClick={() => openModal(trailer)}><EditIcon className="h-4 w-4" /></Button>
                                            <Button size="icon" variant="ghost" onClick={() => handleDelete(trailer.id)}><TrashIcon className="h-4 w-4 text-red-500" /></Button>
                                        </div>
                                    </Td>
                                </Tr>
                            ))}
                        </Tbody>
                    </Table>
                </CardBody>
            </Card>
            
            <TrailerForm 
                isOpen={isModalOpen} 
                onClose={closeModal} 
                trailer={selectedTrailer}
                onSave={(data) => {
                    const trailerData = { ...data, type: 'Dorse' };
                    if (selectedTrailer) {
                        update(selectedTrailer.id, trailerData);
                        showToast('Dorse güncellendi.', 'success');
                    } else {
                        create(trailerData);
                        showToast('Dorse oluşturuldu.', 'success');
                    }
                    closeModal();
                }}
            />
        </div>
    );
};

interface TrailerFormProps {
    isOpen: boolean;
    onClose: () => void;
    trailer: Trailer | null;
    onSave: (data: any) => void;
}

const TrailerForm: React.FC<TrailerFormProps> = ({ isOpen, onClose, trailer, onSave }) => {
    const [formData, setFormData] = useState<Partial<Trailer>>({});

    React.useEffect(() => {
        setFormData(trailer || {});
    }, [trailer, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={trailer ? "Dorse Düzenle" : "Yeni Dorse Ekle"}>
            <form onSubmit={handleSubmit} className="space-y-4">
                 <Input label="Plaka" name="plate" value={formData.plate || ''} onChange={handleChange} required />
                 <Input label="Tip" name="subtype" value={formData.subtype || ''} onChange={handleChange} placeholder="Örn: Tenteli, Frigo..." />
                 <Input label="Kapasite (Ton)" name="capacity" type="number" value={formData.capacity || ''} onChange={handleChange} />
                <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="secondary" onClick={onClose}>İptal</Button>
                    <Button type="submit">Kaydet</Button>
                </div>
            </form>
        </Modal>
    );
};

export default TrailersPage;