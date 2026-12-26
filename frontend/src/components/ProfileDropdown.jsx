import React, { useState, useRef, useEffect } from 'react';
import { signOutToHome } from '../utils/signOut.js';
import { FiChevronDown } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { aparChangePassword, selectAparRole, selectAparUser } from '../store/slices/aparAuthSlice.js';
import { ROLE_LABELS } from '../config/aparRoles.js';
import { toast } from 'sonner';
import { getMinPasswordLength, validatePasswordPolicy } from '../utils/passwordPolicy.js';

export default function ProfileDropdown() {
    const [isOpen, setIsOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [passwordData, setPasswordData] = useState({
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const dispatch = useDispatch();
    const user = useSelector(selectAparUser);
    const role = useSelector(selectAparRole);
    const displayName = user?.name || user?.email || 'Account';
    const roleLabel = ROLE_LABELS[role] || role;
    const dropdownRef = useRef(null);

    // Close dropdown on click outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [dropdownRef]);

    const handleChangePassword = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error("New passwords do not match");
            return;
        }

        const passwordError = validatePasswordPolicy(passwordData.newPassword);
        if (passwordError) {
            toast.error(passwordError);
            return;
        }

        try {
            setIsLoading(true);
            await dispatch(aparChangePassword({
                oldPassword: passwordData.oldPassword,
                newPassword: passwordData.newPassword
            })).unwrap();

            toast.success("Password changed successfully");
            setIsModalOpen(false);
            setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
        } catch (err) {
            console.error(err);
            toast.error(typeof err === 'string' ? err : "Failed to change password");
        } finally {
            setIsLoading(false);
        }
    };

    const passwordField = (label, key, minLength, autoComplete) => (
        <label className="block text-sm font-medium">
            {label}
            <input
                type="password"
                required
                minLength={minLength}
                autoComplete={autoComplete}
                className="mt-1.5 w-full px-4 py-2.5"
                value={passwordData[key]}
                onChange={(e) => setPasswordData({ ...passwordData, [key]: e.target.value })}
            />
        </label>
    );

    const itemClass = 'block w-full cursor-pointer px-4 py-3.5 text-left font-medium transition-colors duration-100 hover:bg-oxblood hover:text-sheet';

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 text-left text-sm"
            >
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[999px] bg-oxblood font-medium text-sheet">
                    {displayName.replace(/^(dr|prof|mr|mrs|ms)\.?\s+/i, '').charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:block">
                    <span className="block max-w-[180px] truncate font-medium">{displayName}</span>
                    <span className="block text-label text-ink/75">{roleLabel}</span>
                </span>
                <span className="sr-only sm:hidden">Account</span>
                <FiChevronDown className={`h-4 w-4 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="iqac-menu absolute right-0 z-50 mt-5 w-64 text-sm">
                    <div className="border-b border-ink/20 p-4">
                        <p className="truncate font-medium">{displayName}</p>
                        <p className="text-ink/75">{roleLabel}</p>
                    </div>
                    <Link to="/apar/profile" onClick={() => setIsOpen(false)} className={itemClass}>My profile</Link>
                    <button type="button" onClick={() => { setIsOpen(false); setIsModalOpen(true); }} className={itemClass}>
                        Change password
                    </button>
                    <button type="button" onClick={signOutToHome} className={`${itemClass} border-t border-ink/20`}>
                        Sign out
                    </button>
                </div>
            )}

            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/50 p-4">
                    <div role="dialog" aria-modal="true" aria-labelledby="change-password-title" className="iqac-menu w-full max-w-md p-6 sm:p-8">
                        <h2 id="change-password-title" className="at-title text-2xl">Change password</h2>
                        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                            {passwordField('Current password', 'oldPassword', undefined, 'current-password')}
                            {passwordField('New password', 'newPassword', getMinPasswordLength(), 'new-password')}
                            {passwordField('Confirm new password', 'confirmPassword', getMinPasswordLength(), 'new-password')}
                            <div className="flex justify-end gap-3 pt-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="at-btn">Cancel</button>
                                <button type="submit" disabled={isLoading} className="at-btn at-btn-primary">
                                    {isLoading ? 'Updating…' : 'Update password'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
