import { useAuth } from '../contexts/AuthContext';
import { t } from '../utils/i18n';

export function useT() {
  const { user } = useAuth();
  const lang = user?.language || 'en';
  return (key) => t(lang, key);
}
