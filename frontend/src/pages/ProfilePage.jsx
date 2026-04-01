import React, { useState } from 'react'
import { useAuth } from '../App.jsx'
import { Button, Input, Label, Separator, Badge } from '../components/ui.jsx'
import { User, Package, LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

const ProfilePage = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.name || '')

  const handleLogout = async () => {
    await logout()
    navigate('/')
    toast.success('Signed out')
  }

  return (
    <div className="min-h-screen bg-background" data-testid="profile-page">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="font-heading text-3xl sm:text-4xl tracking-tight font-medium mb-8">My Account</h1>

        {/* Profile info */}
        <div className="border border-border/50 rounded-sm p-6 bg-card mb-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div>
              <p className="font-medium text-lg">{user?.name}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
              {user?.role === 'admin' && <Badge variant="secondary" className="mt-1">Admin</Badge>}
            </div>
          </div>
          <Separator className="mb-6" />
          <div className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input className="mt-1" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div>
              <Label>Email</Label>
              <Input className="mt-1 opacity-60 cursor-not-allowed" value={user?.email || ''} disabled />
            </div>
            {user?.phone && (
              <div>
                <Label>Phone</Label>
                <Input className="mt-1 opacity-60 cursor-not-allowed" value={user.phone} disabled />
              </div>
            )}
          </div>
        </div>

        {/* Quick links */}
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <Link to="/orders" className="flex items-center gap-3 p-4 border border-border/50 rounded-sm bg-card hover:border-primary/50 transition-colors">
            <Package className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="font-medium text-sm">My Orders</p>
              <p className="text-xs text-muted-foreground">Track your purchases</p>
            </div>
          </Link>
          {user?.role === 'admin' && (
            <Link to="/admin" className="flex items-center gap-3 p-4 border border-border/50 rounded-sm bg-card hover:border-primary/50 transition-colors">
              <User className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-sm">Admin Dashboard</p>
                <p className="text-xs text-muted-foreground">Manage your store</p>
              </div>
            </Link>
          )}
        </div>

        <Button variant="outline" className="w-full rounded-sm text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600" onClick={handleLogout}>
          <LogOut className="h-4 w-4 mr-2" /> Sign Out
        </Button>
      </div>
    </div>
  )
}

export default ProfilePage
