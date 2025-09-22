
import React from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    containerClassName?: string;
}

const Textarea: React.FC<TextareaProps> = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ label, id, containerClassName, className, ...props }, ref) => {
        const textareaId = id || (label ? label.replace(/\s+/g, '-').toLowerCase() : undefined);

        return (
            <div className={containerClassName}>
                {label && <label htmlFor={textareaId} className="block text-sm font-medium text-gray-900 dark:text-gray-200 mb-1">{label}</label>}
                <textarea
                    id={textareaId}
                    ref={ref}
                    className={`block w-full px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm ${className}`}
                    {...props}
                />
            </div>
        );
    }
);

Textarea.displayName = 'Textarea';

export default Textarea;