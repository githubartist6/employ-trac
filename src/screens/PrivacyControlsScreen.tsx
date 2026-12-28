
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
} from "react-native";
import {
  Shield,
  User,
  Users,
  Eye,
  Lock,
  FileText,
  ChevronLeft,
  Info,
  Database,
} from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";

const STORAGE_KEY = "adminPrivacyPreferences";

const defaultPreferences = {
  profileVisibility: true,
  employeeContactVisibility: false,
  sensitiveDataAccess: false,
  activityTracking: true,
  dataSharing: false,
  analytics: false,
};

type Preferences = typeof defaultPreferences;

const PrivacyControlsScreen = () => {
  const navigation = useNavigation();
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);

      if (saved) {
        setPreferences({
          ...defaultPreferences,
          ...JSON.parse(saved),
        });
      }
    } catch (error) {
      console.log("Privacy preferences loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  const togglePreference = async (key: keyof Preferences) => {
    const updated = {
      ...preferences,
      [key]: !preferences[key],
    };

    setPreferences(updated);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
      Alert.alert("Error", "Could not save your privacy preference.");
    }
  };

  const PrivacyOption = ({
    icon,
    title,
    description,
    preferenceKey,
  }: {
    icon: React.ReactNode;
    title: string;
    description: string;
    preferenceKey: keyof Preferences;
  }) => (
    <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
      <View className="flex-row items-center flex-1 mr-3">
        {icon}
        <View className="ml-3 flex-1">
          <Text className="text-gray-800 font-medium">{title}</Text>
          <Text className="text-gray-500 text-xs mt-1">
            {description}
          </Text>
        </View>
      </View>

      <Switch
        trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
        thumbColor={preferences[preferenceKey] ? "#FFFFFF" : "#F4F3F4"}
        ios_backgroundColor="#E0E0E0"
        value={preferences[preferenceKey]}
        onValueChange={() => togglePreference(preferenceKey)}
        disabled={loading}
      />
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="flex-row items-center bg-white px-4 py-4 border-b border-gray-100">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="mr-3"
        >
          <ChevronLeft size={26} color="#333333" />
        </TouchableOpacity>

        <Text className="text-xl font-bold text-gray-800">
          Privacy Controls
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-4 py-5"
        showsVerticalScrollIndicator={false}
      >
        {/* Intro Card */}
        <View className="bg-blue-50 rounded-2xl p-4 mb-6">
          <View className="flex-row items-center mb-2">
            <Shield size={24} color="#2196F3" />
            <Text className="text-blue-800 font-bold text-lg ml-2">
              Your Privacy Matters
            </Text>
          </View>

          <Text className="text-blue-700 text-sm leading-5">
            Manage your privacy preferences and control how your
            information is handled within the app.
          </Text>
        </View>

        {/* Profile Privacy */}
        <Text className="text-gray-500 font-semibold text-sm mb-3 ml-1">
          PROFILE PRIVACY
        </Text>

        <View className="bg-white rounded-xl shadow-sm mb-6">
          <PrivacyOption
            icon={<User size={20} color="#2196F3" />}
            title="Profile Visibility"
            description="Allow your admin profile to be visible to employees."
            preferenceKey="profileVisibility"
          />

          <PrivacyOption
            icon={<Eye size={20} color="#2196F3" />}
            title="Employee Contact Visibility"
            description="Preference for displaying employee contact details."
            preferenceKey="employeeContactVisibility"
          />
        </View>

        {/* Data Privacy */}
        <Text className="text-gray-500 font-semibold text-sm mb-3 ml-1">
          DATA PRIVACY
        </Text>

        <View className="bg-white rounded-xl shadow-sm mb-6">
          <PrivacyOption
            icon={<Lock size={20} color="#2196F3" />}
            title="Sensitive Data Access"
            description="Preference for accessing sensitive employee information."
            preferenceKey="sensitiveDataAccess"
          />

          <PrivacyOption
            icon={<Users size={20} color="#2196F3" />}
            title="Activity Tracking"
            description="Save your preference for account activity tracking."
            preferenceKey="activityTracking"
          />

          <PrivacyOption
            icon={<Database size={20} color="#2196F3" />}
            title="Data Sharing"
            description="Preference for sharing information with external services."
            preferenceKey="dataSharing"
          />

          <PrivacyOption
            icon={<FileText size={20} color="#2196F3" />}
            title="Usage Analytics"
            description="Preference for collecting anonymous app usage data."
            preferenceKey="analytics"
          />
        </View>

        {/* Information */}
        <View className="bg-white rounded-xl p-4 mb-6">
          <View className="flex-row items-center mb-2">
            <Info size={20} color="#2196F3" />
            <Text className="text-gray-800 font-semibold ml-2">
              Privacy Information
            </Text>
          </View>

          <Text className="text-gray-600 text-sm leading-5">
            These are saved preferences on this device. They do not
            currently change server permissions, employee data access,
            analytics collection or data sharing. Backend integration
            is required to enforce these controls.
          </Text>
        </View>

        <Text className="text-center text-gray-400 text-xs mb-8">
          Privacy Controls
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default PrivacyControlsScreen;
