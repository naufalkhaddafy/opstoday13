import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2, Search, FilterX, Calendar, Ticket, Users, Bot, Check, X, Eye } from 'lucide-react';
import { BRAND_ICON_BOX } from '@/lib/brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import { useState, useCallback, useEffect } from 'react';
import type { PaginatedUsers, AdminCompany, AdminUserItem } from '@/types';
import { REPORT_VISIBILITY_OPTIONS } from '@/components/admin/users/ReportVisibilityChecklist';
import { Pagination } from '@/components/shared/Pagination';

type IndexProps = {
    users: PaginatedUsers;
    companies: AdminCompany[];
    groups: { id: number; name: string }[];
    roles: string[];
    filters: {
        search?: string;
        role?: string;
        company_id?: string;
        group_id?: string;
    };
    pageType?: 'users' | 'pool_accounts';
};

export default function UserIndex({ users, companies, groups, roles, filters, pageType = 'users' }: IndexProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || '10');
    const [companyFilter, setCompanyFilter] = useState(filters.company_id || 'all');
    const [groupFilter, setGroupFilter] = useState(filters.group_id || 'all');
    
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<{ id: number; name: string } | null>(null);
    const [visibilityUser, setVisibilityUser] = useState<AdminUserItem | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    // Global loading state listener
    useEffect(() => {
        const unbindStart = router.on('start', () => setIsLoading(true));
        const unbindFinish = router.on('finish', () => setIsLoading(false));
        return () => {
            unbindStart();
            unbindFinish();
        };
    }, []);

    const isPoolPage = pageType === 'pool_accounts';
    const baseUrl = isPoolPage ? '/admin/pool-accounts' : UserController.index().url;

    // Apply filters
    const applyFilters = useCallback(
        (newSearch?: string, newPerPage?: string, newCompany?: string, newGroup?: string) => {
            const query: Record<string, string> = {};
            
            const searchVal = newSearch !== undefined ? newSearch : searchTerm;
            if (searchVal) query.search = searchVal;
            
            const perPageVal = newPerPage !== undefined ? newPerPage : perPage;
            if (perPageVal && perPageVal !== '10') query.per_page = perPageVal;
            
            const companyVal = newCompany !== undefined ? newCompany : companyFilter;
            if (companyVal !== 'all') query.company_id = companyVal;

            const groupVal = newGroup !== undefined ? newGroup : groupFilter;
            if (groupVal !== 'all') query.group_id = groupVal;

            router.get(baseUrl, query, { preserveState: true, preserveScroll: true, replace: true });
        },
        [searchTerm, perPage, companyFilter, groupFilter, baseUrl]
    );

    // Debounce search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchTerm !== (filters.search || '')) {
                applyFilters(searchTerm, undefined, undefined, undefined);
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, filters.search, applyFilters]);

    const handlePerPageChange = (value: string) => {
        setPerPage(value);
        applyFilters(undefined, value, undefined, undefined);
    };

    const handleCompanyChange = (value: string) => {
        setCompanyFilter(value);
        applyFilters(undefined, undefined, value, undefined);
    };

    const handleGroupChange = (value: string) => {
        setGroupFilter(value);
        applyFilters(undefined, undefined, undefined, value);
    };

    const clearFilters = () => {
        setSearchTerm('');
        setPerPage('10');
        setCompanyFilter('all');
        setGroupFilter('all');
        router.get(baseUrl);
    };

    const confirmDelete = (id: number, name: string) => {
        setUserToDelete({ id, name });
        setDeleteModalOpen(true);
    };

    const executeDelete = () => {
        if (userToDelete) {
            router.delete(UserController.destroy({ user: userToDelete.id }).url, {
                onSuccess: () => {
                    setDeleteModalOpen(false);
                    setUserToDelete(null);
                },
            });
        }
    };

    const formatRole = (role: string | null) => {
        if (!role) return '-';
        return role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    };

    const formatDaysOfWeek = (days: number[] | null) => {
        if (!days || days.length === 0) return 'Semua hari';
        if (days.length === 7) return 'Setiap hari';
        
        const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
        const sortedDays = [...days].sort((a, b) => a - b);
        
        const isConsecutive = sortedDays.every((d, i) => i === 0 || d === sortedDays[i - 1] + 1);
        if (isConsecutive && sortedDays.length > 2) {
            return `${dayNames[sortedDays[0] - 1]} - ${dayNames[sortedDays[sortedDays.length - 1] - 1]}`;
        }
        
        return sortedDays.map(d => dayNames[d - 1]).join(', ');
    };

    return (
        <>
            <Head title={isPoolPage ? "Manajemen Pool Account" : "Manajemen User"} />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b mb-6">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                {isPoolPage ? <Bot className="h-6 w-6 text-brand-500" /> : <Users className="h-6 w-6 text-brand-500" />}
                            </div>
                            <div>
                                <CardTitle className="text-xl">{isPoolPage ? "Manajemen Pool Account" : "Manajemen User"}</CardTitle>
                                <CardDescription>{isPoolPage ? "Kelola data akun penampung tiket (Dump/Pool)." : "Kelola data pengguna, peran, dan akses sistem."}</CardDescription>
                            </div>
                        </div>
                        <Button asChild>
                            <Link href={isPoolPage ? UserController.create().url + '?role=pool_account' : UserController.create().url}>
                                <Plus className="mr-2 h-4 w-4" /> {isPoolPage ? "Tambah Pool Account" : "Tambah User"}
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {/* Filters */}
                        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="relative w-full sm:max-w-sm">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari nama, email, atau ID engineer..."
                                    className="pl-8 w-full"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Select value={perPage} onValueChange={handlePerPageChange}>
                                    <SelectTrigger className="w-[80px]">
                                        <SelectValue placeholder="Total" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="10">10</SelectItem>
                                        <SelectItem value="20">20</SelectItem>
                                        <SelectItem value="50">50</SelectItem>
                                        <SelectItem value="100">100</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select value={companyFilter} onValueChange={handleCompanyChange}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih Perusahaan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Perusahaan</SelectItem>
                                        {companies.map((company) => (
                                            <SelectItem key={company.id} value={company.id.toString()}>
                                                {company.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Select value={groupFilter} onValueChange={handleGroupChange}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Pilih Grup" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Grup</SelectItem>
                                        {groups.map((group) => (
                                            <SelectItem key={group.id} value={group.id.toString()}>
                                                {group.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {(filters.search || filters.company_id || filters.group_id || (filters.per_page && filters.per_page !== '10')) && (
                                    <Button variant="ghost" size="icon" onClick={clearFilters} title="Hapus Filter">
                                        <FilterX className="h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Data Table */}
                        <div className="rounded-md border overflow-x-auto relative">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-muted/50 text-muted-foreground font-medium">
                                    <tr>
                                        <th className="px-4 py-3">Nama & Email</th>
                                        <th className="px-4 py-3">Employee ID</th>
                                        <th className="px-4 py-3">Role</th>
                                        <th className="px-4 py-3">Perusahaan & Grup</th>
                                        {!isPoolPage && <th className="px-4 py-3">Shift & Hari</th>}
                                        {!isPoolPage && <th className="px-4 py-3 text-center">Visibility</th>}
                                        <th className="px-4 py-3 text-center">Status</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className={`divide-y ${isLoading ? 'opacity-50 pointer-events-none transition-opacity' : ''}`}>
                                    {users.data.length > 0 ? (
                                        users.data.map((user) => (
                                            <tr key={user.id} className="border-b transition-colors hover:bg-muted/50 last:border-0">
                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-foreground">{user.name}</div>
                                                    <div className="text-xs text-muted-foreground">{user.email}</div>
                                                </td>
                                                <td className="px-4 py-3">{user.employee_id || '-'}</td>
                                                <td className="px-4 py-3">
                                                    {user.role === 'pool_account' ? (
                                                        <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800">
                                                            Pool Account
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline">{formatRole(user.role)}</Badge>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-medium text-foreground">{user.company?.name || '-'}</div>
                                                    <div className="text-xs text-muted-foreground">{user.group?.name || '-'}</div>
                                                </td>
                                                {!isPoolPage && (
                                                    <td className="px-4 py-3">
                                                        {user.active_assignment?.shift ? (
                                                            <div className="flex flex-col gap-0.5">
                                                                <div className="font-medium text-foreground">
                                                                    {user.active_assignment.shift.name} ({user.active_assignment.shift.code})
                                                                </div>
                                                                <div className="text-xs text-muted-foreground">
                                                                    {formatDaysOfWeek(user.active_assignment.days_of_week)}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground text-xs">-</span>
                                                        )}
                                                    </td>
                                                )}
                                                {!isPoolPage && (
                                                    <td className="px-4 py-3 text-center">
                                                        {(() => {
                                                            const activeScopes = REPORT_VISIBILITY_OPTIONS.filter((opt) => user[opt.key]);
                                                            const hasActive = user.is_active && activeScopes.length > 0;
                                                            const label = !user.is_active
                                                                ? 'Nonaktif'
                                                                : `${activeScopes.length}/${REPORT_VISIBILITY_OPTIONS.length}`;

                                                            return (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setVisibilityUser(user)}
                                                                    className="inline-flex cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                                    title="Klik untuk melihat detail visibility"
                                                                >
                                                                    <Badge
                                                                        variant="outline"
                                                                        className={
                                                                            hasActive
                                                                                ? 'h-5 gap-1 border-emerald-600/40 bg-emerald-500/10 px-2 py-0 text-xs text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                                                                                : 'h-5 gap-1 border-border bg-muted/50 px-2 py-0 text-xs text-muted-foreground hover:bg-muted'
                                                                        }
                                                                    >
                                                                        <Eye className="h-3 w-3" />
                                                                        {label}
                                                                    </Badge>
                                                                </button>
                                                            );
                                                        })()}
                                                    </td>
                                                )}
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex flex-col gap-1 items-center">
                                                        <Badge variant={user.is_active ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 h-4">
                                                            {user.is_active ? 'Aktif' : 'Nonaktif'}
                                                        </Badge>
                                                        {user.is_verified && (
                                                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 text-green-600 border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-900">
                                                                Verified
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex justify-end gap-2">
                                                        {!isPoolPage && (
                                                            <>
                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-[#2E7D32] hover:text-[#1B5E20] hover:bg-green-50 dark:text-[#4CAF50] dark:hover:text-green-300 dark:hover:bg-green-950/40" asChild>
                                                                            <Link href={UserController.attendance({ user: user.id }).url}>
                                                                                <Calendar className="h-4 w-4" />
                                                                            </Link>
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>Lihat Absensi & KPI</TooltipContent>
                                                                </Tooltip>

                                                                <Tooltip>
                                                                    <TooltipTrigger asChild>
                                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:text-emerald-300 dark:hover:bg-emerald-950/40" asChild>
                                                                            <Link href={UserController.tickets({ user: user.id }).url}>
                                                                                <Ticket className="h-4 w-4" />
                                                                            </Link>
                                                                        </Button>
                                                                    </TooltipTrigger>
                                                                    <TooltipContent>Report Tiket</TooltipContent>
                                                                </Tooltip>
                                                            </>
                                                        )}

                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                                                                    <Link href={UserController.edit({ user: user.id }).url}>
                                                                        <Pencil className="h-4 w-4" />
                                                                    </Link>
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent>Edit Data</TooltipContent>
                                                        </Tooltip>
                                                        
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <Button 
                                                                    variant="ghost" 
                                                                    size="icon" 
                                                                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                                                    onClick={() => confirmDelete(user.id, user.name)}
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
                                                            </TooltipTrigger>
                                                            <TooltipContent>Hapus User</TooltipContent>
                                                        </Tooltip>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={isPoolPage ? 6 : 8} className="h-24 text-center text-muted-foreground">
                                                Tidak ada data pengguna yang ditemukan.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <Pagination links={users.links} meta={users.meta} />
                    </CardContent>
                </Card>
            </div>

            {/* Delete Confirmation Modal */}
            <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Pengguna</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus pengguna <strong>{userToDelete?.name}</strong>? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Batal</Button>
                        <Button variant="destructive" onClick={executeDelete}>Hapus</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Visibility Detail Modal */}
            <Dialog
                open={visibilityUser !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setVisibilityUser(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Visibility</DialogTitle>
                        <DialogDescription>
                            Detail visibility untuk <strong>{visibilityUser?.name}</strong>
                            {visibilityUser?.employee_id ? ` (${visibilityUser.employee_id})` : ''}.
                        </DialogDescription>
                    </DialogHeader>

                    {visibilityUser && (
                        <div className="space-y-3 py-1">
                            {!visibilityUser.is_active && (
                                <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                                    Akun ini sedang <strong>Nonaktif</strong>, sehingga otomatis tidak muncul di semua halaman maupun laporan walaupun opsi di bawah dicentang.
                                </div>
                            )}

                            {visibilityUser.is_active &&
                                (visibilityUser.show_in_roster || visibilityUser.show_in_api) &&
                                !visibilityUser.employee_id && (
                                    <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                                        Employee ID belum diisi, sehingga user tidak akan muncul di Work Roster maupun sinkronisasi data.
                                    </div>
                                )}

                            <div className="space-y-2">
                                {REPORT_VISIBILITY_OPTIONS.map((option) => {
                                    const enabled = Boolean(visibilityUser[option.key]);
                                    const effectivelyVisible = visibilityUser.is_active && enabled;

                                    return (
                                        <div
                                            key={option.key}
                                            className="flex items-start justify-between gap-3 rounded-md border bg-muted/20 p-2.5"
                                        >
                                            <div className="space-y-0.5">
                                                <div className="text-xs font-medium text-foreground">
                                                    {option.label}
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {option.description}
                                                </p>
                                            </div>
                                            <Badge
                                                variant="outline"
                                                className={
                                                    effectivelyVisible
                                                        ? 'shrink-0 gap-1 border-emerald-600/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300'
                                                        : 'shrink-0 gap-1 border-border bg-muted/50 text-[10px] text-muted-foreground'
                                                }
                                            >
                                                {effectivelyVisible ? (
                                                    <>
                                                        <Check className="h-3 w-3" />
                                                        Tampil
                                                    </>
                                                ) : (
                                                    <>
                                                        <X className="h-3 w-3" />
                                                        Tersembunyi
                                                    </>
                                                )}
                                            </Badge>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button type="button" variant="outline" onClick={() => setVisibilityUser(null)}>
                            Tutup
                        </Button>
                        {visibilityUser && (
                            <Button type="button" asChild>
                                <Link href={UserController.edit({ user: visibilityUser.id }).url}>
                                    <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                    Edit Visibility
                                </Link>
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

import AppLayout from '@/layouts/app-layout';
import { usePage } from '@inertiajs/react';

const LayoutWrapper = ({ children }: { children: React.ReactNode }) => {
    const { props } = usePage<any>();
    const isPoolPage = props.pageType === 'pool_accounts';
    return (
        <AppLayout breadcrumbs={[
            {
                title: isPoolPage ? 'Manajemen Pool Account' : 'Manajemen User',
                href: isPoolPage ? '/admin/pool-accounts' : UserController.index().url,
            }
        ]}>
            {children}
        </AppLayout>
    );
};

UserIndex.layout = (page: React.ReactNode) => <LayoutWrapper>{page}</LayoutWrapper>;

