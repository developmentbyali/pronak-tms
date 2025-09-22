

import React from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

interface LayoutProps {
    children: React.ReactNode;
    currentPage: string;
    setCurrentPage: (page: any) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentPage, setCurrentPage }) => {
    const [sidebarOpen, setSidebarOpen] = React.useState(false);

    return (
        <div className="h-screen flex overflow-hidden bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
            <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
            <div className="flex flex-col w-0 flex-1">
                <Topbar setSidebarOpen={setSidebarOpen} />
                <main className="flex-1 overflow-y-auto focus:outline-none p-6">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;