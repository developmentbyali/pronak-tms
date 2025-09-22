

import React from 'react';
import Card, { CardBody } from './Card';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    colorClass?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, colorClass = 'text-primary-500' }) => {
    return (
        <Card>
            <CardBody className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">{title}</p>
                    <p className="mt-1 text-3xl font-semibold text-gray-900 dark:text-white">{value}</p>
                </div>
                <div className={`flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-md ${colorClass} bg-opacity-10`}>
                    {/* FIX: Explicitly cast the element props to <any> to solve the type inference issue with cloneElement.
                        This allows adding the className prop without TypeScript errors. */}
                    {React.cloneElement(icon as React.ReactElement<any>, { className: `h-6 w-6 ${colorClass}` })}
                </div>
            </CardBody>
        </Card>
    );
};

export default StatCard;