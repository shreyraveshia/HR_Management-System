/**
 * Landing Page
 */

import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle, Clock, Users, Shield, BarChart3 } from 'lucide-react';

const features = [
    {
        icon: <Users className="w-6 h-6" />,
        title: 'Employee Management',
        description: 'Manage your workforce with comprehensive employee profiles and records.',
    },
    {
        icon: <Clock className="w-6 h-6" />,
        title: 'Attendance Tracking',
        description: 'Track attendance with geolocation and real-time check-in/check-out.',
    },
    {
        icon: <CheckCircle className="w-6 h-6" />,
        title: 'Leave Management',
        description: 'Streamline leave requests with automated workflows and approvals.',
    },
    {
        icon: <BarChart3 className="w-6 h-6" />,
        title: 'Analytics & Reports',
        description: 'Get insights with comprehensive analytics and exportable reports.',
    },
];

export default function LandingPage() {
    return (
        <div className="min-h-screen bg-white dark:bg-neutral-950">
            {/* Header */}
            <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-lg border-b border-neutral-200 dark:border-neutral-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <Link to="/" className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
                                <Shield className="w-4 h-4 text-white" />
                            </div>
                            <span className="text-xl font-bold gradient-text">Dayflow</span>
                        </Link>

                        <div className="flex items-center gap-4">
                            <Link to="/signin" className="text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors">
                                Sign In
                            </Link>
                            <Link to="/signup" className="btn-primary btn-md">
                                Get Started
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            {/* Hero */}
            <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto text-center">
                    <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 animate-fadeIn">
                        Modern HR Management
                        <br />
                        <span className="gradient-text">Made Simple</span>
                    </h1>
                    <p className="text-xl text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto mb-10 animate-slideUp">
                        Streamline your HR operations with our all-in-one platform.
                        Manage attendance, leaves, payroll, and analytics effortlessly.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slideUp">
                        <Link to="/signup" className="btn-primary btn-xl">
                            Start Free Trial
                            <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link to="/signin" className="btn-outline btn-xl">
                            Sign In
                        </Link>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="py-20 px-4 sm:px-6 lg:px-8 bg-neutral-50 dark:bg-neutral-900/50">
                <div className="max-w-7xl mx-auto">
                    <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
                        Everything You Need
                    </h2>
                    <p className="text-neutral-600 dark:text-neutral-400 text-center max-w-2xl mx-auto mb-12">
                        Comprehensive tools to manage your entire HR workflow in one place.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map((feature, index) => (
                            <div
                                key={index}
                                className="card p-6 card-hover"
                            >
                                <div className="w-12 h-12 rounded-xl gradient-bg flex items-center justify-center text-white mb-4">
                                    {feature.icon}
                                </div>
                                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                                <p className="text-neutral-600 dark:text-neutral-400 text-sm">
                                    {feature.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-neutral-200 dark:border-neutral-800">
                <div className="max-w-7xl mx-auto text-center">
                    <p className="text-sm text-neutral-500">
                        © {new Date().getFullYear()} Dayflow HRMS. All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    );
}
