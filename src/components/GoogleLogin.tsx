/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Employee } from '../types';
import { 
  Sparkles, 
  Settings, 
  AlertCircle, 
  Lock, 
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface GoogleLoginProps {
  employees: Employee[];
  onLoginSuccess: (userData: {
    email: string;
    name: string;
    picture?: string;
    role: 'admin' | 'employee';
    employeeId?: string;
  }) => void;
  onAddEmployee: (empData: { legalName: string; englishName: string; usualStartTime: string; usualEndTime: string; avatar: string }) => void;
}

const GoogleIcon = () => (
  <svg className="w-5 h-5 mr-2 shrink-0" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
  </svg>
);

export const GoogleLogin: React.FC<GoogleLoginProps> = ({ 
  employees, 
  onLoginSuccess
}) => {
  const [googleClientId, setGoogleClientId] = useState<string>(() => {
    return localStorage.getItem('google_client_id_config') || (import.meta as any).env.VITE_GOOGLE_CLIENT_ID || '379414758568-dkmdkmqrr8n0i0pd940d6js66s6rehbc.apps.googleusercontent.com';
  });
  
  const [showConfig, setShowConfig] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [useTrailingSlash, setUseTrailingSlash] = useState<boolean>(() => {
    const saved = localStorage.getItem('google_oauth_use_trailing_slash');
    return saved === 'true';
  });

  // Load centralized configuration from server on mount
  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        if (data && data.googleClientId) {
          setGoogleClientId(data.googleClientId);
        }
      })
      .catch(err => console.warn('Could not load Google Client ID config.', err));
  }, []);

  const handleToggleTrailingSlash = (val: boolean) => {
    setUseTrailingSlash(val);
    localStorage.setItem('google_oauth_use_trailing_slash', String(val));
  };

  const handleGoogleSignIn = () => {
    setLoginError(null);
    const clientId = googleClientId;
    if (!clientId) {
      setLoginError("Configuration error: Client ID missing.");
      return;
    }
    setIsLoading(true);

    const redirectUri = useTrailingSlash 
      ? `${window.location.origin}/` 
      : window.location.origin;
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=openid%20email%20profile&prompt=select_account`;
    
    const authWindow = window.open(authUrl, 'google_oauth_popup', 'width=500,height=600');
    if (!authWindow) {
      setLoginError("Popup blocked. Please allow popups for this site.");
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const handleOAuthMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === 'GOOGLE_OAUTH_SUCCESS') {
        try {
          const response = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${event.data.accessToken}`);
          const profile = await response.json();
          if (profile.email) {
            const normalizedInput = profile.email.trim().toLowerCase();
            const matched = employees.find(emp => emp.email?.toLowerCase() === normalizedInput);
            if (matched) {
              const targetRole = matched.systemRole === 'owner' ? 'admin' : 'employee';
              onLoginSuccess({ 
                email: normalizedInput, 
                name: profile.name, 
                role: targetRole, 
                employeeId: matched.id 
              });
            } else if (normalizedInput === 'louise.ziyi.lin@gmail.com') {
              onLoginSuccess({ email: normalizedInput, name: profile.name, role: 'admin' });
            } else {
              setLoginError("Access Denied: Email not registered.");
              setIsLoading(false);
            }
          }
        } catch {
          setLoginError("Verification failed.");
          setIsLoading(false);
        }
      } else if (event.data?.type === 'GOOGLE_OAUTH_ERROR') {
        setLoginError("Authentication failed.");
        setIsLoading(false);
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [employees]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-[380px] bg-white border border-slate-200 rounded-2xl shadow-xl p-8 flex flex-col items-center">
        <Sparkles className="w-10 h-10 text-amber-500 mb-6" />
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Shining Stars Daycare</h1>
        <p className="text-slate-400 text-sm mb-8">Staff Portal</p>

        <button
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full flex items-center justify-center py-3 px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-semibold transition-all shadow-md disabled:opacity-50"
        >
          <GoogleIcon />
          {isLoading ? 'Signing in...' : 'Sign in with Google'}
        </button>

        {loginError && (
          <p className="mt-4 text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100 w-full text-center">
            {loginError}
          </p>
        )}

        <button 
          onClick={() => setShowConfig(!showConfig)}
          className="mt-6 text-slate-400 hover:text-slate-600 flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold"
        >
          <Settings className="w-3 h-3" /> Advanced Settings
        </button>

        {showConfig && (
          <div className="mt-4 pt-4 border-t border-slate-100 w-full space-y-4">
             <div className="flex gap-2">
                <button
                    onClick={() => handleToggleTrailingSlash(true)}
                    className={`flex-1 py-1 text-[10px] font-bold rounded ${useTrailingSlash ? 'bg-amber-100 text-amber-700' : 'bg-slate-100'}`}
                >
                    With /
                </button>
                <button
                    onClick={() => handleToggleTrailingSlash(false)}
                    className={`flex-1 py-1 text-[10px] font-bold rounded ${!useTrailingSlash ? 'bg-amber-100 text-amber-700' : 'bg-slate-100'}`}
                >
                    Without /
                </button>
             </div>
             <p className="text-[9px] text-slate-400 text-center">Redirect URI: {window.location.origin}{useTrailingSlash ? '/' : ''}</p>
          </div>
        )}
      </div>
    </div>
  );
};
