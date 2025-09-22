

import React from 'react';

export const Table: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            {children}
        </table>
    </div>
);

export const Thead: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <thead className="bg-gray-50 dark:bg-gray-700">
        {children}
    </thead>
);

export const Tbody: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
        {children}
    </tbody>
);

export const Tr: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <tr className={className}>{children}</tr>
);

// FIX: Allow standard HTML attributes like colSpan to be passed to Th and make children optional.
export const Th: React.FC<{ children?: React.ReactNode; className?: string } & React.ThHTMLAttributes<HTMLTableCellElement>> = ({ children, className, ...props }) => (
    <th scope="col" className={`px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${className}`} {...props}>
        {children}
    </th>
);

// FIX: Allow standard HTML attributes like colSpan to be passed to Td and make children optional.
export const Td: React.FC<{ children?: React.ReactNode; className?: string } & React.TdHTMLAttributes<HTMLTableCellElement>> = ({ children, className, ...props }) => (
    <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300 ${className}`} {...props}>
        {children}
    </td>
);
