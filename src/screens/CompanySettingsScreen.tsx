import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import {
  ChevronLeft,
  Save,
  Building,
  MapPin,
  Phone,
  Mail,
  Globe,
  Briefcase,
  Users,
  CheckCircle2,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const COMPANY_STORAGE_KEY = "hrmaster_company_settings";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  violet: "#5B3BFF",
  blue: "#4F6BED",
  background: "#F4F6FC",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
  green: "#15803D",
};

const INDUSTRY_OPTIONS = [
  "Human Resources",
  "IT & Software",
  "Healthcare",
  "Retail & E-commerce",
  "Finance",
];

const SIZE_OPTIONS = [
  "1-50 employees",
  "50-200 employees",
  "200-500 employees",
  "500+ employees",
];

const CompanySettingsScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const [companyData, setCompanyData] = useState({
    name: "HRMaster Pro Inc.",
    address: "456 Corporate Blvd, Floor 10, Business City, BC 12345",
    phone: "+1 (555) 987-6543",
    email: "contact@hrmasterpro.com",
    website: "https://www.hrmasterpro.com",
    industry: "Human Resources",
    size: "50-200 employees",
  });

  useEffect(() => {
    AsyncStorage.getItem(COMPANY_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        setCompanyData((prev) => ({ ...prev, ...parsed }));
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    if (!companyData.name.trim()) {
      Alert.alert("Validation", "Please enter a company name.");
      return;
    }

    try {
      setSaving(true);
      Haptics.selectionAsync();
      await AsyncStorage.setItem(
        COMPANY_STORAGE_KEY,
        JSON.stringify(companyData)
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
      Alert.alert("Success", "Company settings saved successfully!");
    } catch {
      Alert.alert("Error", "Unable to save company settings.");
    } finally {
      setSaving(false);
    }
  };

  const inputBoxStyle = (field: string) => ({
    backgroundColor: focusedField === field ? "#FFFFFF" : "#F7F8FC",
    borderWidth: 1.5,
    borderColor: focusedField === field ? COLORS.purple : COLORS.border,
  });

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.background }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.purple} />

      {/* Top Purple Inset Strip */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + 80,
          backgroundColor: COLORS.purple,
        }}
      />

      {/* Curved Purple Header */}
      <View
        className="px-5 pb-5"
        style={{
          paddingTop: insets.top + 12,
          backgroundColor: COLORS.purple,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          overflow: "hidden",
        }}
      >
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              navigation.goBack();
            }}
            activeOpacity={0.75}
            className="w-10 h-10 rounded-xl items-center justify-center"
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          >
            <ChevronLeft size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <View className="ml-3.5 flex-1">
            <Text className="text-xl font-bold text-white">
              Company Settings
            </Text>
            <Text
              className="text-xs mt-0.5"
              style={{ color: "rgba(255,255,255,0.85)" }}
            >
              Organization profile & contact details
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        style={{ backgroundColor: COLORS.background }}
        contentContainerStyle={{ padding: 18, paddingBottom: 38 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {savedToast && (
          <View
            className="flex-row items-center rounded-2xl px-4 py-3 mb-4"
            style={{
              backgroundColor: COLORS.lavender,
              borderWidth: 1,
              borderColor: "#D8DCFF",
            }}
          >
            <CheckCircle2 size={18} color={COLORS.purple} />
            <Text
              className="text-xs font-semibold ml-2"
              style={{ color: COLORS.navy }}
            >
              Settings saved locally.
            </Text>
          </View>
        )}

        {/* Company Information Card */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View className="flex-row items-center mb-4">
            <View
              className="w-10 h-10 rounded-xl items-center justify-center mr-3"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Building size={20} color={COLORS.purple} />
            </View>
            <View>
              <Text className="text-base font-bold" style={{ color: COLORS.text }}>
                Company Information
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
                Shown on reports & workspace headers
              </Text>
            </View>
          </View>

          {/* Company Name */}
          <View className="mb-4">
            <Text
              className="text-xs font-semibold mb-2"
              style={{ color: COLORS.navy }}
            >
              Company Name
            </Text>
            <View
              className="flex-row items-center rounded-xl px-3.5 py-2.5"
              style={inputBoxStyle("name")}
            >
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Building size={16} color={COLORS.purple} />
              </View>
              <TextInput
                className="flex-1 ml-3 text-sm"
                style={{ color: COLORS.text }}
                value={companyData.name}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, name: text })
                }
                placeholder="Enter company name"
                placeholderTextColor={COLORS.muted}
              />
            </View>
          </View>

          {/* Address */}
          <View className="mb-4">
            <Text
              className="text-xs font-semibold mb-2"
              style={{ color: COLORS.navy }}
            >
              Address
            </Text>
            <View
              className="flex-row items-start rounded-xl px-3.5 py-2.5"
              style={inputBoxStyle("address")}
            >
              <View
                className="w-8 h-8 rounded-lg items-center justify-center mt-0.5"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <MapPin size={16} color={COLORS.purple} />
              </View>
              <TextInput
                className="flex-1 ml-3 text-sm"
                style={{ color: COLORS.text, minHeight: 48 }}
                value={companyData.address}
                onFocus={() => setFocusedField("address")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, address: text })
                }
                placeholder="Enter company address"
                placeholderTextColor={COLORS.muted}
                multiline
              />
            </View>
          </View>

          {/* Phone */}
          <View className="mb-4">
            <Text
              className="text-xs font-semibold mb-2"
              style={{ color: COLORS.navy }}
            >
              Phone
            </Text>
            <View
              className="flex-row items-center rounded-xl px-3.5 py-2.5"
              style={inputBoxStyle("phone")}
            >
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Phone size={16} color={COLORS.purple} />
              </View>
              <TextInput
                className="flex-1 ml-3 text-sm"
                style={{ color: COLORS.text }}
                value={companyData.phone}
                onFocus={() => setFocusedField("phone")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, phone: text })
                }
                placeholder="Enter phone number"
                placeholderTextColor={COLORS.muted}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          {/* Email */}
          <View className="mb-4">
            <Text
              className="text-xs font-semibold mb-2"
              style={{ color: COLORS.navy }}
            >
              Email
            </Text>
            <View
              className="flex-row items-center rounded-xl px-3.5 py-2.5"
              style={inputBoxStyle("email")}
            >
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Mail size={16} color={COLORS.purple} />
              </View>
              <TextInput
                className="flex-1 ml-3 text-sm"
                style={{ color: COLORS.text }}
                value={companyData.email}
                onFocus={() => setFocusedField("email")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, email: text })
                }
                placeholder="Enter email address"
                placeholderTextColor={COLORS.muted}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Website */}
          <View className="mb-1">
            <Text
              className="text-xs font-semibold mb-2"
              style={{ color: COLORS.navy }}
            >
              Website
            </Text>
            <View
              className="flex-row items-center rounded-xl px-3.5 py-2.5"
              style={inputBoxStyle("website")}
            >
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Globe size={16} color={COLORS.purple} />
              </View>
              <TextInput
                className="flex-1 ml-3 text-sm"
                style={{ color: COLORS.text }}
                value={companyData.website}
                onFocus={() => setFocusedField("website")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, website: text })
                }
                placeholder="Enter website URL"
                placeholderTextColor={COLORS.muted}
                keyboardType="url"
                autoCapitalize="none"
              />
            </View>
          </View>
        </View>

        {/* Organization Scale Card */}
        <View
          className="bg-white rounded-2xl p-5 mb-6"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View className="flex-row items-center mb-4">
            <View
              className="w-10 h-10 rounded-xl items-center justify-center mr-3"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Briefcase size={20} color={COLORS.purple} />
            </View>
            <View>
              <Text className="text-base font-bold" style={{ color: COLORS.text }}>
                Organization Details
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
                Industry & workforce size
              </Text>
            </View>
          </View>

          {/* Industry */}
          <View className="mb-4">
            <Text
              className="text-xs font-semibold mb-2"
              style={{ color: COLORS.navy }}
            >
              Industry
            </Text>
            <View
              className="rounded-xl px-3.5 py-2.5 mb-2.5"
              style={inputBoxStyle("industry")}
            >
              <TextInput
                className="text-sm"
                style={{ color: COLORS.text }}
                value={companyData.industry}
                onFocus={() => setFocusedField("industry")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, industry: text })
                }
                placeholder="Enter industry"
                placeholderTextColor={COLORS.muted}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {INDUSTRY_OPTIONS.map((opt) => {
                const active = companyData.industry === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setCompanyData({ ...companyData, industry: opt });
                    }}
                    className="mr-2 px-3 py-1.5 rounded-full"
                    style={{
                      backgroundColor: active ? COLORS.purple : COLORS.lavender,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: active ? "#FFFFFF" : COLORS.navy }}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Company Size */}
          <View>
            <View className="flex-row items-center mb-2">
              <Users size={14} color={COLORS.purple} />
              <Text
                className="text-xs font-semibold ml-1.5"
                style={{ color: COLORS.navy }}
              >
                Company Size
              </Text>
            </View>
            <View
              className="rounded-xl px-3.5 py-2.5 mb-2.5"
              style={inputBoxStyle("size")}
            >
              <TextInput
                className="text-sm"
                style={{ color: COLORS.text }}
                value={companyData.size}
                onFocus={() => setFocusedField("size")}
                onBlur={() => setFocusedField(null)}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, size: text })
                }
                placeholder="Enter company size"
                placeholderTextColor={COLORS.muted}
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {SIZE_OPTIONS.map((opt) => {
                const active = companyData.size === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setCompanyData({ ...companyData, size: opt });
                    }}
                    className="mr-2 px-3 py-1.5 rounded-full"
                    style={{
                      backgroundColor: active ? COLORS.purple : COLORS.lavender,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{ color: active ? "#FFFFFF" : COLORS.navy }}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>

        {/* Save CTA */}
        <TouchableOpacity
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
          className="rounded-2xl py-4 items-center justify-center flex-row"
          style={{
            backgroundColor: COLORS.purple,
            shadowColor: COLORS.purple,
            shadowOpacity: 0.25,
            shadowRadius: 10,
            elevation: 4,
          }}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Save size={19} color="#FFFFFF" />
              <Text className="text-white font-bold text-base ml-2">
                Save Changes
              </Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

export default CompanySettingsScreen;