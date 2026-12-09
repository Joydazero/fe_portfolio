import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import ThemeToggle from './ThemeToggle';

const Navbar: React.FC = () => {
    const location = useLocation();

    const navItems = [
        { name: 'Intro', path: '/about' },
        { name: 'Projects', path: '/projects' },
        { name: 'Practice', path: '/practice/code' },
        // { name: 'Guestbook', path: '/guestbook' },
    ];

    return (
        <>
            <nav aria-label="Main navigation" className="flex flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6 lg:px-10 py-2 sm:py-5 sticky top-0 bg-white dark:bg-gray-900 supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-gray-900/70 backdrop-blur-xl z-50 border-b border-gray-100 dark:border-gray-800 transition-colors duration-300">
                <Link to="/" className="inline-flex min-h-11 items-center text-xl sm:text-2xl font-black tracking-tighter dark:text-white">
                    DAYOUNG<span className="text-accent">.</span>
                </Link>
                <div className="flex w-full flex-wrap items-center gap-x-4 sm:w-auto sm:gap-x-8 lg:gap-x-12">
                    {navItems.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            aria-current={location.pathname === item.path ? 'page' : undefined}
                            className={`relative inline-flex min-h-11 items-center text-xs sm:text-sm font-bold uppercase tracking-wider sm:tracking-widest transition-colors ${location.pathname === item.path ? 'text-black dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white'
                                }`}
                        >
                            {item.name}
                            {location.pathname === item.path && (
                                <motion.div
                                    layoutId="nav-underline"
                                    className="absolute bottom-1 left-0 right-0 h-0.5 bg-black dark:bg-white"
                                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                />
                            )}
                        </Link>
                    ))}
                </div>
            </nav>
            <div className="flex justify-end">
                <ThemeToggle />
            </div>
        </>
    );
};

export default Navbar;
