import React, { useState, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { AppContext } from '../contexts/AppContext';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Card, { CardBody } from '../components/ui/Card';

const LoginPage: React.FC = () => {
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('admin123');
    const [error, setError] = useState('');
    const { login } = useContext(AuthContext);
    const { settings } = useContext(AppContext);

    // FIX: Added the missing handleSubmit function to handle form submissions and log the user in.
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const success = login(username, password);
        if (!success) {
            setError('Geçersiz kullanıcı adı veya şifre.');
        }
    };

    const hasImageLogo = settings?.companyLogo && settings.companyLogo.startsWith('data:image');

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col justify-center items-center p-4">
            <div className="text-center mb-8">
                 {hasImageLogo ? (
                    <img src={settings.companyLogo} alt={settings.companyName || 'Şirket Logosu'} className="mx-auto h-20 w-auto object-contain" />
                 ) : (
                    <div className="text-6xl mx-auto">{settings?.companyLogo || '🚚'}</div>
                 )}
                <h1 className="text-4xl font-bold text-primary-600 mt-4">{settings?.companyName || 'TMS Pro'}</h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">Ultimate Transport Management System</p>
            </div>
            <Card className="w-full max-w-md">
                <CardBody>
                    <form onSubmit={handleSubmit} className="space-y-6">
                         <h2 className="text-2xl font-semibold text-center text-gray-900 dark:text-gray-200">Giriş Yap</h2>
                        <Input
                            label="Kullanıcı Adı"
                            id="username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                        <Input
                            label="Şifre"
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        {error && <p className="text-sm text-red-500">{error}</p>}
                        <Button type="submit" className="w-full">
                            Giriş Yap
                        </Button>
                    </form>
                </CardBody>
            </Card>
        </div>
    );
};

export default LoginPage;
