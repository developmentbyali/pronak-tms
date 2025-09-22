
import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    containerClassName?: string;
    children: React.ReactNode;
}

const Select: React.FC<SelectProps> = React.forwardRef<HTMLSelectElement, SelectProps>(
    ({ label, id, containerClassName, className, children, ...props }, ref) => {
        const selectId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

        return (
            <div className={containerClassName}>
                {label && <label htmlFor={selectId} className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">{label}</label>}
                <select
                    id={selectId}
                    ref={ref}
                    className={`block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-gray-900 dark:text-white focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm ${className}`}
                    {...props}
                >
                    {children}
                </select>
            </div>
        );
    }
);

Select.displayName = 'Select';

export default Select;