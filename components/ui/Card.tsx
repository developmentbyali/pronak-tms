

import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
}

const Card: React.FC<CardProps> = ({ children, className }) => (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 ${className}`}>
        {children}
    </div>
);

interface CardHeaderProps {
    children: React.ReactNode;
    className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ children, className }) => (
    <div className={`p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center ${className}`}>
        {children}
    </div>
);

interface CardTitleProps {
    children: React.ReactNode;
    // FIX: Added optional className to allow custom styling of the CardTitle component.
    className?: string;
}

export const CardTitle: React.FC<CardTitleProps> = ({ children, className }) => (
    <h3 className={`text-lg font-semibold text-gray-900 dark:text-white ${className || ''}`}>{children}</h3>
);

interface CardBodyProps {
    children: React.ReactNode;
    className?: string;
}

export const CardBody: React.FC<CardBodyProps> = ({ children, className }) => (
    <div className={`p-4 ${className}`}>
        {children}
    </div>
);

interface CardFooterProps {
    children: React.ReactNode;
    className?: string;
}

export const CardFooter: React.FC<CardFooterProps> = ({ children, className }) => (
    <div className={`p-4 border-t border-gray-200 dark:border-gray-700 ${className}`}>
        {children}
    </div>
);


export default Card;
