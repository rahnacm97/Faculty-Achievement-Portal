import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { publicApi, facultyApi } from '../services/api';

const FacultyContext = createContext(null);

export function FacultyProvider({ children }) {
  const [config, setConfig] = useState({
    academicYears: [],
    semesters: [],
    categories: [],
    departments: [],
  });
  const [configLoading, setConfigLoading] = useState(true);

  // Pre-session wizard state
  const [draftFaculty, setDraftFaculty] = useState(() => {
    try {
      const saved = sessionStorage.getItem('fap_wizard_faculty');
      return saved
        ? JSON.parse(saved)
        : {
            facultyName: '',
            facultyId: '',
            designation: '',
            department: '',
            email: '',
            contactNumber: '',
          };
    } catch {
      return {
        facultyName: '',
        facultyId: '',
        designation: '',
        department: '',
        email: '',
        contactNumber: '',
      };
    }
  });

  const [draftPeriod, setDraftPeriod] = useState(() => {
    try {
      const saved = sessionStorage.getItem('fap_wizard_period');
      return saved ? JSON.parse(saved) : { academicYearId: '', semesterId: '' };
    } catch {
      return { academicYearId: '', semesterId: '' };
    }
  });

  const [draftSelectedCategories, setDraftSelectedCategories] = useState(() => {
    try {
      const saved = sessionStorage.getItem('fap_wizard_categories');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Active authenticated collection session state
  const [sessionToken, setSessionToken] = useState(() => sessionStorage.getItem('fap_session_token') || '');
  const [dashboardData, setDashboardData] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(false);

  // Held in memory only for immediate acknowledgement screen after session creation
  const [oneTimeCredentials, setOneTimeCredentials] = useState(null);

  const loadPublicConfig = useCallback(async () => {
    setConfigLoading(true);
    try {
      const { data } = await publicApi.get('/config');
      setConfig(data);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublicConfig().catch(() => {});
  }, [loadPublicConfig]);

  useEffect(() => {
    sessionStorage.setItem('fap_wizard_faculty', JSON.stringify(draftFaculty));
  }, [draftFaculty]);

  useEffect(() => {
    sessionStorage.setItem('fap_wizard_period', JSON.stringify(draftPeriod));
  }, [draftPeriod]);

  useEffect(() => {
    sessionStorage.setItem('fap_wizard_categories', JSON.stringify(draftSelectedCategories));
  }, [draftSelectedCategories]);

  const refreshDashboard = useCallback(async () => {
    if (!sessionToken) return null;
    setSessionLoading(true);
    try {
      const { data } = await facultyApi.get('/session');
      setDashboardData(data);
      return data;
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        sessionStorage.removeItem('fap_session_token');
        setSessionToken('');
        setDashboardData(null);
      }
      throw err;
    } finally {
      setSessionLoading(false);
    }
  }, [sessionToken]);

  useEffect(() => {
    if (sessionToken && !dashboardData) {
      refreshDashboard().catch(() => {});
    }
  }, [sessionToken, dashboardData, refreshDashboard]);

  const activateSession = (token, credentials = null) => {
    sessionStorage.setItem('fap_session_token', token);
    setSessionToken(token);
    if (credentials) {
      setOneTimeCredentials(credentials);
    }
  };

  const clearSession = () => {
    sessionStorage.removeItem('fap_session_token');
    sessionStorage.removeItem('fap_wizard_faculty');
    sessionStorage.removeItem('fap_wizard_period');
    sessionStorage.removeItem('fap_wizard_categories');
    setSessionToken('');
    setDashboardData(null);
    setOneTimeCredentials(null);
    setDraftFaculty({
      facultyName: '',
      facultyId: '',
      designation: '',
      department: '',
      email: '',
      contactNumber: '',
    });
    setDraftPeriod({ academicYearId: '', semesterId: '' });
    setDraftSelectedCategories([]);
  };

  return (
    <FacultyContext.Provider
      value={{
        config,
        configLoading,
        loadPublicConfig,
        draftFaculty,
        setDraftFaculty,
        draftPeriod,
        setDraftPeriod,
        draftSelectedCategories,
        setDraftSelectedCategories,
        sessionToken,
        dashboardData,
        setDashboardData,
        sessionLoading,
        refreshDashboard,
        activateSession,
        clearSession,
        oneTimeCredentials,
        setOneTimeCredentials,
      }}
    >
      {children}
    </FacultyContext.Provider>
  );
}

export function useFaculty() {
  const ctx = useContext(FacultyContext);
  if (!ctx) throw new Error('useFaculty must be used within FacultyProvider');
  return ctx;
}

