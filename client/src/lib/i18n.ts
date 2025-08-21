import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      // Navigation
      'kenya_disaster_monitor': 'Kenya Disaster Impact Monitor',
      'real_time_dashboard': 'Real-time satellite-powered resilience dashboard',
      'overview': 'Overview',
      'analytics': 'Analytics', 
      'reports': 'Reports',
      'voice': 'Voice',
      'ai_assistant': 'AI Assistant',
      'details': 'Details',
      'export': 'Export',
      
      // Alerts
      'active_alerts': 'Active Alerts',
      'extreme_drought': 'Extreme Drought',
      'moderate_drought': 'Moderate Drought',
      'biomass_loss': 'Biomass Loss Detected',
      
      // Data Sources
      'data_sources': 'Data Sources',
      'chirps_rainfall': 'CHIRPS Rainfall',
      'sentinel1_sar': 'Sentinel-1 SAR',
      'sentinel2_optical': 'Sentinel-2 Optical',
      'esa_biomass': 'ESA Biomass',
      
      // Risk Levels
      'risk_levels': 'Risk Levels',
      'extreme_risk': 'Extreme Risk',
      'high_risk': 'High Risk',
      'moderate_risk': 'Moderate Risk',
      'low_risk': 'Low Risk',
      
      // Counties
      'turkana': 'Turkana',
      'marsabit': 'Marsabit',
      'nairobi': 'Nairobi',
      'mombasa': 'Mombasa',
      
      // Actions
      'generate_report': 'Generate Report',
      'create_alert': 'Create Alert',
      'export_data': 'Export Data',
      'send_message': 'Send Message',
      'close': 'Close',
      
      // Voice Commands
      'voice_command_active': 'Voice Command Active',
      'try_command': 'Try: "Show drought conditions in Turkana"',
      
      // Chat
      'ask_placeholder': 'Ask about drought conditions, generate reports...',
      'show_latest_alerts': 'Show latest alerts',
      'compare_counties': 'Compare counties',
      'generate_summary': 'Generate summary'
    }
  },
  sw: {
    translation: {
      // Navigation (Swahili)
      'kenya_disaster_monitor': 'Kijuzi cha Madhara ya Majanga Kenya',
      'real_time_dashboard': 'Dashibodi ya satelaiti ya wakati halisi',
      'overview': 'Muhtasari',
      'analytics': 'Uchanganuzi',
      'reports': 'Ripoti',
      'voice': 'Sauti',
      'ai_assistant': 'Msaidizi wa AI',
      'details': 'Maelezo',
      'export': 'Hamisha',
      
      // Alerts
      'active_alerts': 'Tahadhari za Sasa',
      'extreme_drought': 'Ukame Mkuu',
      'moderate_drought': 'Ukame Wastani',
      'biomass_loss': 'Upungufu wa Mazao Umegundulika',
      
      // Data Sources
      'data_sources': 'Vyanzo vya Data',
      'chirps_rainfall': 'Mvua ya CHIRPS',
      'sentinel1_sar': 'Sentinel-1 SAR',
      'sentinel2_optical': 'Sentinel-2 Optical',
      'esa_biomass': 'ESA Biomass',
      
      // Risk Levels
      'risk_levels': 'Viwango vya Hatari',
      'extreme_risk': 'Hatari Kubwa',
      'high_risk': 'Hatari ya Juu',
      'moderate_risk': 'Hatari ya Wastani',
      'low_risk': 'Hatari Ndogo',
      
      // Actions
      'generate_report': 'Unda Ripoti',
      'create_alert': 'Unda Tahadhari',
      'export_data': 'Hamisha Data',
      'send_message': 'Tuma Ujumbe',
      'close': 'Funga',
      
      // Voice Commands
      'voice_command_active': 'Amri za Sauti Zinafanya Kazi',
      'try_command': 'Jaribu: "Onyesha hali ya ukame Turkana"',
      
      // Chat
      'ask_placeholder': 'Uliza kuhusu hali ya ukame, unda ripoti...',
      'show_latest_alerts': 'Onyesha tahadhari za hivi karibuni',
      'compare_counties': 'Linganisha kaunti',
      'generate_summary': 'Unda muhtasari'
    }
  },
  ki: {
    translation: {
      // Navigation (Kikuyu)
      'kenya_disaster_monitor': 'Gĩkurukani kĩa Mwanangĩko wa Mĩgũũrani Kenya',
      'real_time_dashboard': 'Kibao kĩa satellite ya ihinda rĩrĩa rĩrĩ',
      'overview': 'Mũkurukano',
      'analytics': 'Gũtuĩria',
      'reports': 'Marĩa Mandĩkĩtwo',
      'voice': 'Mũgambo',
      'ai_assistant': 'Mũteithia wa AI',
      'details': 'Ũhoro Mũingĩ',
      'export': 'Ruta',
      
      // Alerts
      'active_alerts': 'Marinya ma Rĩu',
      'extreme_drought': 'Mwaka Mũnene',
      'moderate_drought': 'Mwaka wa Gatagatĩ',
      'biomass_loss': 'Kũmenyeka Kwega kwa Mĩmera',
      
      // Actions
      'generate_report': 'Ũmbe Rĩboti',
      'create_alert': 'Ũmbe Thaithaiya',
      'export_data': 'Ruta Ũhoro',
      'send_message': 'Tũma Ndũmĩrĩri',
      'close': 'Hinga'
    }
  },
  luo: {
    translation: {
      // Navigation (Luo)
      'kenya_disaster_monitor': 'Jagi mar Kethruok mag Masira e Kenya',
      'real_time_dashboard': 'Bao mar satellite mar kinde machon',
      'overview': 'Ngʼeyo duto',
      'analytics': 'Pimo',
      'reports': 'Riport',
      'voice': 'Dwol',
      'ai_assistant': 'Jakony mar AI',
      'details': 'Weche mangʼeny',
      'export': 'Gol oko',
      
      // Alerts
      'active_alerts': 'Siem mochon',
      'extreme_drought': 'Kel maduong',
      'moderate_drought': 'Kel matin',
      'biomass_loss': 'Yudo mar Cham Oseyudi',
      
      // Actions
      'generate_report': 'Los Riport',
      'create_alert': 'Los Siem',
      'export_data': 'Gol Weche oko',
      'send_message': 'Or Wach',
      'close': 'Lor'
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  });

export default i18n;
