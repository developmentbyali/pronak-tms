

import React, { useState, useRef, useEffect } from 'react';

interface PopoverProps {
    trigger: React.ReactElement;
    children: React.ReactNode;
    contentClassName?: string;
}

const Popover: React.FC<PopoverProps> = ({ trigger, children, contentClassName }) => {
    const [isOpen, setIsOpen] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);

    const togglePopover = () => setIsOpen(!isOpen);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div className="relative inline-block" ref={popoverRef}>
            {/* FIX: Cast the trigger element's props to <any> to allow adding the onClick handler
                without TypeScript errors, as Popover is designed to work with any clickable element. */}
            {React.cloneElement(trigger as React.ReactElement<any>, { onClick: togglePopover })}
            {isOpen && (
                <div className={`absolute right-0 mt-2 w-64 origin-top-right rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-20 ${contentClassName}`}>
                    {children}
                </div>
            )}
        </div>
    );
};

export default Popover;