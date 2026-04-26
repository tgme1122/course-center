import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, Plus, Search, MoreVertical, Edit, Trash2, Loader2, MapPin, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { courseCentersService } from '../../../lib/services/courseCenters.service';
import { CourseCenter } from '../../../types';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { toast } from 'sonner';
import { Label } from '../../../components/ui/label';
import { Input } from '../../components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';

export function CourseCentersPage() {
  const { t } = useTranslation();
  const [centers, setCenters] = useState<CourseCenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState<CourseCenter | null>(null);
  const [processing, setProcessing] = useState(false);

  const [form, setForm] = useState({
    name: '',
    address: '',
    status: true,
    includeAdmin: false,
    adminFullName: '',
    adminEmail: '',
    adminPhone: '',
    adminPassword: ''
  });

  useEffect(() => {
    fetchCenters();
  }, []);

  const fetchCenters = async () => {
    try {
      setLoading(true);
      const data = await courseCentersService.getAll();
      setCenters(data);
    } catch (error) {
      toast.error('Failed to fetch course centers');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingCenter(null);
    setForm({ 
      name: '', 
      address: '', 
      status: true,
      includeAdmin: false,
      adminFullName: '',
      adminEmail: '',
      adminPhone: '',
      adminPassword: ''
    });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (center: CourseCenter) => {
    setEditingCenter(center);
    setForm({
      name: center.name,
      address: center.address || '',
      status: center.status,
      includeAdmin: false,
      adminFullName: '',
      adminEmail: '',
      adminPhone: '',
      adminPassword: ''
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('Center name is required');
      return;
    }

    if (!editingCenter && form.includeAdmin) {
      if (!form.adminFullName.trim() || !form.adminPhone.trim() || !form.adminPassword.trim()) {
        toast.error('Please fill the required admin fields');
        return;
      }
      if (form.adminPassword.length < 8) {
        toast.error('Admin password must be at least 8 characters');
        return;
      }
    }

    try {
      setProcessing(true);
      if (editingCenter) {
        await courseCentersService.update(editingCenter.id, {
          name: form.name,
          address: form.address,
          status: form.status
        });
        toast.success('Course center updated successfully');
      } else {
        const payload: any = {
           name: form.name,
           address: form.address,
           status: form.status
        };
        if (form.includeAdmin) {
           payload.admin = {
               full_name: form.adminFullName,
               email: form.adminEmail,
               phone_number: form.adminPhone,
               password: form.adminPassword
           };
        }
        await courseCentersService.create(payload);
        toast.success('Course center created successfully');
      }
      setIsDialogOpen(false);
      fetchCenters();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to save course center');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCenter) return;
    try {
      setProcessing(true);
      await courseCentersService.delete(editingCenter.id);
      toast.success('Course center deleted successfully');
      setIsDeleteDialogOpen(false);
      fetchCenters();
    } catch (error) {
      toast.error('Failed to delete course center');
    } finally {
      setProcessing(false);
    }
  };

  const filteredCenters = centers.filter(center => 
    center.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    center.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gradient">{t('nav.course_centers')}</h2>
          <p className="text-sm text-muted-foreground">Manage and monitor all educational centers across the network.</p>
        </div>
        <Button 
          onClick={handleOpenCreate}
          className="rounded-2xl px-6 py-6 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95"
        >
          <Plus className="mr-2 h-5 w-5" />
          {t('common.add')}
        </Button>
      </div>

      <div className="relative group max-w-md">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-soft" />
        <input
          type="text"
          placeholder="Search by name or address..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="h-12 w-full rounded-2xl border border-border/60 bg-background/50 pl-11 pr-4 text-sm outline-none transition-soft focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/5"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 animate-pulse rounded-[32px] bg-accent/20" />
          ))
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredCenters.map((center) => (
              <motion.div
                key={center.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-card hover-glow group relative overflow-hidden border border-border/40 bg-background/40 p-6 transition-soft hover:border-primary/20"
              >
                <div className="flex items-start justify-between">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-inner transition-soft ${
                    center.status ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                  }`}>
                    <Building2 className="h-7 w-7" />
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="rounded-xl hover:bg-accent/50">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 rounded-2xl border-border/40 bg-background/80 p-2 backdrop-blur-xl">
                      <DropdownMenuItem 
                        onClick={() => handleOpenEdit(center)}
                        className="rounded-xl gap-3 py-2.5 cursor-pointer"
                      >
                        <Edit className="h-4 w-4" /> {t('common.edit')}
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => {
                          setEditingCenter(center);
                          setIsDeleteDialogOpen(true);
                        }}
                        className="rounded-xl gap-3 py-2.5 text-danger focus:text-danger focus:bg-danger/5 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" /> {t('common.delete')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="mt-5 space-y-2">
                  <h3 className="text-xl font-bold tracking-tight group-hover:text-primary transition-colors">{center.name}</h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{center.address || 'No address provided'}</span>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-border/10 pt-4">
                  <Badge 
                    className={`rounded-xl px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      center.status 
                        ? 'bg-success/10 text-success border-success/20 hover:bg-success/20' 
                        : 'bg-muted text-muted-foreground border-border/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {center.status ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {center.status ? 'Active' : 'Inactive'}
                    </div>
                  </Badge>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/50">
                    SaaS Tenant
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        
        {!loading && filteredCenters.length === 0 && (
          <div className="col-span-full py-32 text-center bg-accent/5 rounded-[40px] border border-dashed border-border/60">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-accent/20">
              <Building2 className="h-10 w-10 text-muted-foreground/30" />
            </div>
            <h3 className="mt-5 text-xl font-bold">No centers found</h3>
            <p className="mt-2 text-muted-foreground max-w-xs mx-auto">Try adjusting your search or add a new course center to get started.</p>
            <Button 
               variant="outline" 
               className="mt-8 rounded-xl"
               onClick={handleOpenCreate}
            >
              Add first center
            </Button>
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto rounded-[32px] border-border/40 bg-card/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {editingCenter ? t('common.edit') : t('common.add')} Course Center
            </DialogTitle>
            <DialogDescription>
              {editingCenter ? 'Update the details for this educational center.' : 'Register a new educational center to the system.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-6">
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-sm font-bold ml-1">Center Name</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Everest Academy"
                className="h-12 rounded-2xl bg-accent/30 border-border/60 focus:bg-background"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="address" className="text-sm font-bold ml-1">Address</Label>
              <Input
                id="address"
                value={form.address}
                onChange={(e) => setForm(p => ({ ...p, address: e.target.value }))}
                placeholder="e.g. Tashkent, Yunusobod dist."
                className="h-12 rounded-2xl bg-accent/30 border-border/60 focus:bg-background"
              />
            </div>
            <div className="flex items-center justify-between p-4 rounded-2xl bg-accent/20 border border-border/40">
               <div>
                  <p className="text-sm font-bold">Active Status</p>
                  <p className="text-xs text-muted-foreground">Enable or disable this center</p>
               </div>
               <button
                  type="button"
                  onClick={() => setForm(p => ({ ...p, status: !p.status }))}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    form.status ? 'bg-primary' : 'bg-muted'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      form.status ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
               </button>
            </div>

            {!editingCenter && (
              <div className="space-y-4 pt-4 border-t border-border/40">
                <div className="flex items-center justify-between">
                   <div>
                      <p className="text-sm font-bold text-primary">Initial Administrator</p>
                      <p className="text-xs text-muted-foreground">Create a super user for this center</p>
                   </div>
                   <button
                      type="button"
                      onClick={() => setForm(p => ({ ...p, includeAdmin: !p.includeAdmin }))}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        form.includeAdmin ? 'bg-primary' : 'bg-muted'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          form.includeAdmin ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                   </button>
                </div>

                <AnimatePresence>
                  {form.includeAdmin && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="grid gap-4 overflow-hidden pt-2"
                    >
                      <div className="grid gap-2">
                        <Label htmlFor="adminName" className="text-sm font-bold ml-1">Admin Full Name <span className="text-danger">*</span></Label>
                        <Input
                          id="adminName"
                          value={form.adminFullName}
                          onChange={(e) => setForm(p => ({ ...p, adminFullName: e.target.value }))}
                          placeholder="e.g. John Doe"
                          className="h-11 rounded-2xl bg-accent/30 border-border/60 focus:bg-background"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label htmlFor="adminPhone" className="text-sm font-bold ml-1">Phone <span className="text-danger">*</span></Label>
                          <Input
                            id="adminPhone"
                            value={form.adminPhone}
                            onChange={(e) => setForm(p => ({ ...p, adminPhone: e.target.value }))}
                            placeholder="+998"
                            className="h-11 rounded-2xl bg-accent/30 border-border/60 focus:bg-background"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="adminEmail" className="text-sm font-bold ml-1">Email <span className="text-xs text-muted-foreground font-normal">(Optional)</span></Label>
                          <Input
                            id="adminEmail"
                            value={form.adminEmail}
                            onChange={(e) => setForm(p => ({ ...p, adminEmail: e.target.value }))}
                            placeholder="john@example.com"
                            className="h-11 rounded-2xl bg-accent/30 border-border/60 focus:bg-background"
                          />
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="adminPass" className="text-sm font-bold ml-1">Password <span className="text-danger">*</span></Label>
                        <Input
                          id="adminPass"
                          type="password"
                          value={form.adminPassword}
                          onChange={(e) => setForm(p => ({ ...p, adminPassword: e.target.value }))}
                          placeholder="Min. 8 characters"
                          className="h-11 rounded-2xl bg-accent/30 border-border/60 focus:bg-background"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          <DialogFooter className="gap-3 sm:justify-between">
            <Button
              variant="ghost"
              onClick={() => setIsDialogOpen(false)}
              className="rounded-2xl flex-1"
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSave}
              disabled={processing}
              className="rounded-2xl flex-1 shadow-lg shadow-primary/20"
            >
              {processing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingCenter ? t('common.save') : t('common.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Alert Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="rounded-[32px] border-border/40 bg-card/95 backdrop-blur-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the 
              <span className="font-bold text-foreground"> {editingCenter?.name} </span> 
              course center and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3">
            <AlertDialogCancel className="rounded-2xl flex-1">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={processing}
              className="rounded-2xl flex-1 bg-danger text-white hover:bg-danger/90 shadow-lg shadow-danger/20"
            >
              {processing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Center
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
