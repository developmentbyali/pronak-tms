

import React, { useState, useContext } from 'react';
import { AuthContext } from './contexts/AuthContext';
import { AppContext } from './contexts/AppContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LoadsPage from './pages/LoadsPage';
import CustomersPage from './pages/CustomersPage';
import SuppliersPage from './pages/SuppliersPage';
import ShippersPage from './pages/ShippersPage';
import DriversPage from './pages/DriversPage';
import VehiclesPage from './pages/VehiclesPage';
import InvoicesPage from './pages/InvoicesPage';
import ExpensesPage from './pages/ExpensesPage';
import MaintenancePage from './pages/MaintenancePage';
import DocumentsPage from './pages/DocumentsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import CrmPage from './pages/CrmPage';
import SettingsPage from './pages/SettingsPage';
import AccountingPage from './pages/AccountingPage';
import FuelPage from './pages/FuelPage';
import PayrollPage from './pages/PayrollPage';
import PromissoryNotesPage from './pages/PromissoryNotesPage';


type Page = 'dashboard' | 'loads' | 'customers' | 'suppliers' | 'shippers' | 'drivers' | 'vehicles' | 'invoices' | 'expenses' | 'maintenance' | 'documents' | 'analytics' | 'crm' | 'settings' | 'accounting' | 'fuel' | 'payroll' | 'promissory-notes';

const App: React.FC = () => {
    const { user } = useContext(AuthContext);
    const { theme } = useContext(AppContext);
    const [currentPage, setCurrentPage] = useState<Page>('dashboard');

    React.useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        root.classList.add(theme);
    }, [theme]);

    if (!user) {
        return <LoginPage />;
    }

    const renderPage = () => {
        switch (currentPage) {
            case 'dashboard': return <DashboardPage />;
            case 'loads': return <LoadsPage />;
            case 'customers': return <CustomersPage />;
            case 'suppliers': return <SuppliersPage />;
            case 'shippers': return <ShippersPage />;
            case 'drivers': return <DriversPage />;
            case 'vehicles': return <VehiclesPage />;
            case 'invoices': return <InvoicesPage />;
            case 'expenses': return <ExpensesPage />;
            case 'accounting': return <AccountingPage />;
            case 'fuel': return <FuelPage />;
            case 'payroll': return <PayrollPage />;
            case 'promissory-notes': return <PromissoryNotesPage />;
            case 'maintenance': return <MaintenancePage />;
            case 'documents': return <DocumentsPage />;
            case 'analytics': return <AnalyticsPage />;
            case 'crm': return <CrmPage />;
            case 'settings': return <SettingsPage />;
            default: return <DashboardPage />;
        }
    };

    return (
        <Layout currentPage={currentPage} setCurrentPage={setCurrentPage}>
            {renderPage()}
        </Layout>
    );
};

export default App;