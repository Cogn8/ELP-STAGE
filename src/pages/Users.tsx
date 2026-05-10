import React, { useState, useEffect } from "react";
import { 
  UserCog, 
  Plus, 
  Search, 
  Filter, 
  MoreHorizontal, 
  Mail, 
  Shield, 
  Trash2, 
  UserCheck, 
  UserPlus,
  RefreshCw,
  Building
} from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogTrigger
} from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function Users() {
  const { user, userRole } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [formData, setFormData] = useState({
    displayName: "",
    email: "",
    role: "",
    password: "password123", // Temporary password
    tenantId: user?.tenantId || ""
  });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await api.get(`/users?tenantId=${user?.tenantId}`);
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  const fetchTenants = async () => {
    if (userRole === "super_admin") {
      try {
        const data = await api.get("/tenants");
        setTenants(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error("Failed to fetch tenants");
      }
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchTenants();
  }, [user?.tenantId]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        createdBy: user?.displayName
      };
      await api.post("/users", payload);
      toast.success("User created successfully");
      setIsAddUserOpen(false);
      setFormData({
        displayName: "",
        email: "",
        role: "",
        password: "password123",
        tenantId: user?.tenantId || ""
      });
      fetchUsers();
    } catch (e) {
      toast.error("Failed to create user");
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (!confirm("Are you sure you want to remove this user?")) return;
    try {
      await api.delete(`/users/${uid}`);
      toast.success("User removed");
      fetchUsers();
    } catch (e) {
      toast.error("Failed to remove user");
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "super_admin": return <Badge className="bg-red-500">Super Admin</Badge>;
      case "tenant_service_admin": return <Badge className="bg-purple-500">Service Admin</Badge>;
      case "tenant_admin": return <Badge className="bg-blue-500">Tenant Admin</Badge>;
      case "tenant_compliance_officer": return <Badge className="bg-amber-500">Compliance</Badge>;
      case "tenant_account_admin": return <Badge className="bg-emerald-500">Accounts</Badge>;
      default: return <Badge variant="outline">{role}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Team Management</h1>
          <p className="text-slate-500 font-medium">
            Manage administrative access and permissions for your {userRole === "super_admin" ? "global team" : "organization"}.
          </p>
        </div>
        <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
          <DialogTrigger className="bg-slate-900 h-11 px-6 gap-2 rounded-xl text-white hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10 inline-flex items-center justify-center font-medium cursor-pointer">
            <UserPlus className="h-4 w-4" />
            Add Team Member
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <form onSubmit={handleAddUser}>
              <DialogHeader>
                <DialogTitle>Provision New User</DialogTitle>
                <DialogDescription>
                  Enter details to create a new administrative user with specific access controls.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-6 py-6">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input 
                    required 
                    value={formData.displayName} 
                    onChange={e => setFormData({...formData, displayName: e.target.value})} 
                    placeholder="e.g. John Doe" 
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input 
                    required 
                    type="email" 
                    value={formData.email} 
                    onChange={e => setFormData({...formData, email: e.target.value})} 
                    placeholder="john@company.com" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Access Role</Label>
                    <Select 
                      required 
                      value={formData.role} 
                      onValueChange={v => setFormData({...formData, role: v})}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {userRole === "super_admin" && (
                          <SelectItem value="tenant_service_admin">Service Admin</SelectItem>
                        )}
                        {(userRole === "super_admin" || userRole === "tenant_admin") && (
                          <>
                            <SelectItem value="tenant_admin">Tenant Admin</SelectItem>
                            <SelectItem value="tenant_compliance_officer">Compliance Officer</SelectItem>
                            <SelectItem value="tenant_account_admin">Account Admin</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  {userRole === "super_admin" && (
                    <div className="space-y-2">
                      <Label>Tenant Context</Label>
                      <Select 
                        value={formData.tenantId} 
                        onValueChange={v => setFormData({...formData, tenantId: v})}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select tenant" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="global">Global (System)</SelectItem>
                          {tenants.map(t => (
                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddUserOpen(false)}>Cancel</Button>
                <Button type="submit" className="bg-slate-900 text-white">Create Account</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-xl shadow-slate-200/50 bg-white">
          <CardHeader className="pb-2">
            <CardDescription className="font-bold flex items-center gap-1.5 text-blue-600">
              <Shield className="h-3 w-3" /> SECURITY STATUS
            </CardDescription>
            <CardTitle className="text-2xl font-black">{users.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">Total active administrative seats across {userRole === "super_admin" ? "all tenants" : "your tenant"}.</p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-xl shadow-slate-200/50 bg-white">
          <CardHeader className="pb-2">
            <CardDescription className="font-bold flex items-center gap-1.5 text-purple-600">
              <Building className="h-3 w-3" /> AUDIT TRAIL
            </CardDescription>
            <CardTitle className="text-2xl font-black">Logged</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-slate-500">All administrative actions are tracked in the global compliance log.</p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl shadow-slate-200/50 bg-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardDescription className="font-bold flex items-center gap-1.5 text-blue-100">
              <RefreshCw className="h-3 w-3" /> PENDING
            </CardDescription>
            <CardTitle className="text-2xl font-black">0</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-blue-100">User accounts currently awaiting first-time login verification.</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-2xl shadow-slate-200/60 overflow-hidden bg-white">
        <CardHeader className="bg-slate-50/50 border-b p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <UserCog className="h-5 w-5 text-slate-600" />
              Administrative Personnel
            </CardTitle>
            <div className="flex gap-2">
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input 
                  placeholder="Search members..." 
                  className="pl-10 h-10 border-none bg-white shadow-inner"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon" className="shrink-0" onClick={fetchUsers}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow>
                <TableHead className="font-bold text-xs text-slate-500 h-12">MEMBER</TableHead>
                <TableHead className="font-bold text-xs text-slate-500 h-12">ROLE</TableHead>
                <TableHead className="font-bold text-xs text-slate-500 h-12">TENANT</TableHead>
                <TableHead className="font-bold text-xs text-slate-500 h-12">STATUS</TableHead>
                <TableHead className="text-right h-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-slate-400">Loading team members...</TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                        <UserCog className="h-8 w-8 text-slate-300" />
                      </div>
                      <p className="text-slate-500 font-medium tracking-tight uppercase text-xs">No personnel found</p>
                      <Button variant="link" className="text-blue-600" onClick={() => setIsAddUserOpen(true)}>Add team member</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredUsers.map((u, i) => (
                <motion.tr 
                  key={u.uid}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="group hover:bg-slate-50/80 transition-colors"
                >
                  <TableCell className="py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400 text-xs shadow-sm">
                        {u.displayName.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900">{u.displayName}</span>
                        <span className="text-xs text-slate-400 flex items-center gap-1"><Mail className="h-3 w-3" /> {u.email}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="py-4">{getRoleBadge(u.role)}</TableCell>
                  <TableCell className="py-4">
                    <Badge variant="outline" className="bg-slate-50 border-slate-200 text-slate-600 text-[10px] uppercase font-bold">
                      {tenants.find(t => t.id === u.tenantId)?.name || u.tenantId}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-4">
                    <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold uppercase tracking-wider">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </div>
                  </TableCell>
                  <TableCell className="py-4 text-right px-6">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end" className="w-48 font-sans">
                        <DropdownMenuLabel>User Actions</DropdownMenuLabel>
                        <DropdownMenuItem>View permissions</DropdownMenuItem>
                        <DropdownMenuItem>Reset password</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600 focus:text-red-700 focus:bg-red-50" onClick={() => handleDeleteUser(u.uid)}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Deactivate Access
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
