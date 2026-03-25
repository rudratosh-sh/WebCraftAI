'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  locale: string;
  avatar: string | null;
}

export default function SettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const token = (session as any)?.accessToken;
  const [activeTab, setActiveTab] = React.useState('profile');
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [name, setName] = React.useState('');
  const [locale, setLocale] = React.useState('en');
  const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Load profile on mount
  React.useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const { data } = await res.json();
          setProfile(data.user);
          setName(data.user.name);
          setLocale(data.user.locale || 'en');
          setAvatarPreview(data.user.avatar);
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, [token]);

  const handleTabChange = (value: string) => {
    if (value === 'ai') {
      router.push('/dashboard/settings/ai');
    } else {
      setActiveTab(value);
    }
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile) return;

    const formData = new FormData();
    formData.append('file', avatarFile);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile/avatar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (res.ok) {
        const { data } = await res.json();
        setAvatarPreview(data.avatarUrl);
        setAvatarFile(null);
        alert('Avatar uploaded successfully');
      } else {
        alert('Failed to upload avatar');
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      alert('Failed to upload avatar');
    }
  };

  const handleAvatarRemove = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile/avatar`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setAvatarPreview(null);
        setAvatarFile(null);
        alert('Avatar removed successfully');
      } else {
        alert('Failed to remove avatar');
      }
    } catch (error) {
      console.error('Avatar remove error:', error);
      alert('Failed to remove avatar');
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      // Upload avatar if changed
      if (avatarFile) {
        await handleAvatarUpload();
      }

      // Update profile
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, locale }),
      });

      if (res.ok) {
        const { data } = await res.json();
        setProfile(data.user);
        alert('Profile updated successfully');
      } else {
        alert('Failed to update profile');
      }
    } catch (error) {
      console.error('Save profile error:', error);
      alert('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] mb-6">Settings</h1>
          <p className="text-[var(--text-secondary)]">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)] mb-6">Settings</h1>

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="ai">AI Settings</TabsTrigger>
            <TabsTrigger value="notifications" disabled>
              Notifications
              <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-[var(--bg-warning)] text-[var(--text-warning)]">
                Coming soon
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-lg p-6">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Profile Settings</h2>

              {/* Avatar Section */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-[var(--text-primary)] mb-3">Avatar</label>
                <div className="flex items-center gap-4">
                  <Avatar
                    src={avatarPreview}
                    alt={profile?.name || 'User'}
                    fallback={profile ? getInitials(profile.name) : '?'}
                    size="xl"
                  />
                  <div className="flex flex-col gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleAvatarSelect}
                      className="hidden"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {avatarFile ? 'Change Photo' : 'Upload Photo'}
                    </Button>
                    {avatarPreview && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleAvatarRemove}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
                {avatarFile && (
                  <p className="text-xs text-[var(--text-tertiary)] mt-2">
                    New photo selected. Click Save to upload.
                  </p>
                )}
              </div>

              {/* Name Field */}
              <div className="mb-4">
                <Input
                  label="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </div>

              {/* Locale Selector */}
              <div className="mb-6">
                <Select
                  label="Language"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value)}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'es', label: 'Español' },
                    { value: 'fr', label: 'Français' },
                    { value: 'de', label: 'Deutsch' },
                    { value: 'zh', label: '中文' },
                  ]}
                />
              </div>

              {/* Save Button */}
              <div className="flex justify-end">
                <Button onClick={handleSaveProfile} isLoading={isSaving}>
                  Save Changes
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notifications">
            {/* This tab is disabled, so content won't render */}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
