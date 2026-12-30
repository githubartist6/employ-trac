
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from "react-native";
import {
  ChevronRight,
  Bell,
  User,
  Shield,
  HelpCircle,
  Info,
  LogOut,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Users,
  Building,
  Lock,
  Key,
  Settings,
  RefreshCw,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { CommonActions, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";

const BLUE = "#0056B3";
const LIGHT_BLUE = "#EAF3FF";

const AdminSettings = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);
  const [reportNotifications, setReportNotifications] = useState(true);

  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    phone: "",
    department: "",
    position: "",
    address: "",
  });

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [statsData, setStatsData] = useState({
    totalEmployees: 0,
    pendingLeaves: 0,
    compliance: 0,
  });

  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const fetchAdminProfile = async () => {
    setLoadingProfile(true);
    setProfileError(null);

    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        setProfileError("No authentication token found");
        return;
      }

      const res = await fetch(
        "https://employ-trac.onrender.com/admin/profile",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!res.ok) throw new Error(`Status ${res.status}`);

      const body = await res.json();

      if (body && body.success && body.data) {
        setProfileData({
          name: body.data.name || "N/A",
          email: body.data.email || "N/A",
          phone: body.data.phone || "N/A",
          department: body.data.company || "N/A",
          position: body.data.position || "N/A",
          address: body.data.address || "N/A",
        });
      } else {
        setProfileError("Invalid response from server");
      }
    } catch (err: any) {
      setProfileError(err.message || "Failed to fetch admin profile");
    } finally {
      setLoadingProfile(false);
    }
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    setStatsError(null);

    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        setStatsError("No authentication token found");
        return;
      }

      const overviewRes = await fetch(
        "https://employ-trac.onrender.com/admin/overview",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!overviewRes.ok) throw new Error(`Status ${overviewRes.status}`);

      const overviewBody = await overviewRes.json();
      const totalEmployees = overviewBody?.data?.totalEmployees || 0;

      const pendingRes = await fetch(
        "https://employ-trac.onrender.com/admin/pending-leaves-count",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!pendingRes.ok) throw new Error(`Status ${pendingRes.status}`);

      const pendingBody = await pendingRes.json();
      const pendingLeaves = pendingBody?.data?.pendingLeaves || 0;

      const compliance =
        totalEmployees > 0
          ? Math.round(
              ((totalEmployees - pendingLeaves) / totalEmployees) * 100
            )
          : 0;

      setStatsData({
        totalEmployees,
        pendingLeaves,
        compliance,
      });
    } catch (err: any) {
      setStatsError(err.message || "Failed to fetch stats");
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchAdminProfile();
    fetchStats();
  }, []);

  const handleLogout = () => {
    Haptics.selectionAsync(); 
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await AsyncStorage.multiRemove([
              "token",
              "user",
              "employee",
              "admin",
            ]);

            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: "AdminLogin" }],
              })
            );
          } catch (error) {
            console.error("Admin logout error:", error);
            Alert.alert("Error", "Unable to logout. Please try again.");
          }
        },
      },
    ]);
  };

  const SettingRow = ({
    icon: Icon,
    title,
    subtitle,
    onPress,
    last = false,
  }: any) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className={`flex-row items-center px-4 py-4 ${
        last ? "" : "border-b border-gray-100"
      }`}
    >
      <View className="w-10 h-10 rounded-xl items-center justify-center bg-blue-50">
        <Icon size={19} color={BLUE} />
      </View>

      <View className="flex-1 ml-3">
        <Text className="text-gray-800 font-semibold text-sm">{title}</Text>
        {subtitle ? (
          <Text className="text-gray-400 text-xs mt-1">{subtitle}</Text>
        ) : null}
      </View>

      <ChevronRight size={19} color="#9CA3AF" />
    </TouchableOpacity>
  );

  const ProfileRow = ({ icon: Icon, label, value, last = false }: any) => (
    <View
      className={`flex-row items-center py-4 ${
        last ? "" : "border-b border-gray-100"
      }`}
    >
      <View className="w-10 h-10 rounded-xl bg-gray-50 items-center justify-center">
        <Icon size={18} color="#64748B" />
      </View>

      <View className="flex-1 ml-3">
        <Text className="text-gray-400 text-xs mb-1">{label}</Text>
        <Text className="text-gray-800 text-sm font-semibold">
          {value || "N/A"}
        </Text>
      </View>
    </View>
  );

  const StatCard = ({ icon: Icon, label, value, color, bg }: any) => (
    <View className="flex-1 bg-white rounded-2xl p-3 border border-gray-100">
      <View
        className="w-9 h-9 rounded-xl items-center justify-center mb-3"
        style={{ backgroundColor: bg }}
      >
        <Icon size={18} color={color} />
      </View>

      <Text className="text-xl font-bold text-gray-900">
        {value}
      </Text>

      <Text className="text-gray-500 text-xs mt-1">{label}</Text>
    </View>
  );

  const NotificationRow = ({
    title,
    subtitle,
    value,
    onChange,
    last = false,
  }: any) => (
    <View
      className={`flex-row items-center justify-between py-3 ${
        last ? "" : "border-b border-gray-50"
      }`}
    >
      <View className="flex-1 mr-3">
        <Text className="text-gray-700 text-sm font-medium">{title}</Text>
        <Text className="text-gray-400 text-xs mt-1">{subtitle}</Text>
      </View>

      <Switch
        trackColor={{ false: "#E2E8F0", true: BLUE }}
        thumbColor="#FFFFFF"
        ios_backgroundColor="#E2E8F0"
        onValueChange={onChange}
        value={value}
      />
    </View>
  );

  const SectionHeader = ({ title, subtitle }: any) => (
    <View className="mb-3 mt-2">
      <Text className="text-gray-900 text-base font-bold">{title}</Text>
      {subtitle ? (
        <Text className="text-gray-400 text-xs mt-1">{subtitle}</Text>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FB]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 35 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Page Header */}
        <View className="flex-row items-center justify-between mb-5">
          <View>
            <Text className="text-gray-900 text-2xl font-bold">
              Settings
            </Text>
            <Text className="text-gray-500 text-sm mt-1">
              Manage your account and preferences
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              fetchAdminProfile();
              fetchStats();
            }}
            activeOpacity={0.7}
            className="w-11 h-11 bg-white rounded-xl border border-gray-100 items-center justify-center"
          >
            <RefreshCw size={19} color={BLUE} />
          </TouchableOpacity>
        </View>

        {/* Profile Header */}
        <View className="bg-white rounded-3xl overflow-hidden mb-5 border border-gray-100">
          <View className="h-24 bg-[#8B72D8]">
            <View className="absolute right-[-20] top-[-35] w-36 h-36 rounded-full bg-white/10" />
            <View className="absolute right-16 top-12 w-16 h-16 rounded-full bg-white/10" />
          </View>

          <View className="px-5 pb-5">
            <View className="flex-row items-end justify-between -mt-11">
              <View className="w-24 h-24 rounded-3xl bg-white p-1.5">
                <View className="flex-1 rounded-2xl bg-blue-50 items-center justify-center">
                  <User size={42} color="#8B72D8" />
                </View>
              </View>

              <View className="bg-blue-50 rounded-full px-3 py-1.5 flex-row items-center mb-2">
                <View className="w-2 h-2 rounded-full bg-blue-600 mr-2" />
                <Text className="text-blue-700 text-xs font-semibold">
                  Administrator
                </Text>
              </View>
            </View>

            <View className="mt-3">
              {loadingProfile ? (
                <ActivityIndicator color={BLUE} />
              ) : (
                <>
                  <Text className="text-gray-900 text-xl font-bold">
                    {profileData.name || "Admin"}
                  </Text>

                  <Text className="text-gray-500 text-sm mt-1">
                    {profileData.position || "Administrator"}
                  </Text>

                  <View className="flex-row items-center mt-2">
                    <Building size={14} color="#94A3B8" />
                    <Text className="text-gray-500 text-xs ml-1.5">
                      {profileData.department || "Company"}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {profileError ? (
              <Text className="text-red-500 text-xs mt-2">
                {profileError}
              </Text>
            ) : null}

            <View className="flex-row mt-5 pt-4 border-t border-gray-100">
              <View className="flex-1">
                <Text className="text-gray-400 text-xs">Email</Text>
                <Text
                  numberOfLines={1}
                  className="text-gray-700 text-xs font-semibold mt-1"
                >
                  {profileData.email || "Loading..."}
                </Text>
              </View>

              <View className="w-px bg-gray-100 mx-3" />

              <View className="flex-1">
                <Text className="text-gray-400 text-xs">Phone</Text>
                <Text className="text-gray-700 text-xs font-semibold mt-1">
                  {profileData.phone || "Loading..."}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Statistics */}
        <SectionHeader title="Organization Overview" subtitle="Quick organization summary" />

        {statsError ? (
          <View className="bg-white rounded-2xl p-4 mb-4">
            <Text className="text-red-500 text-sm">{statsError}</Text>
          </View>
        ) : null}

        <View className="flex-row gap-3 mb-5">
          <StatCard
            icon={Users}
            label="Employees"
            value={loadingStats ? "..." : statsData.totalEmployees}
            color="#8B72D8"
            bg="#F3EFFB"
          />

          <StatCard
            icon={Briefcase}
            label="Pending Leaves"
            value={loadingStats ? "..." : statsData.pendingLeaves}
            color="#D97706"
            bg="#FFF7E6"
          />

          <StatCard
            icon={Shield}
            label="Compliance"
            value={loadingStats ? "..." : `${statsData.compliance}%`}
            color="#0F766E"
            bg="#E6F7F5"
          />
        </View>

        {/* Profile Information */}
        <SectionHeader
          title="Profile Information"
          subtitle="Your registered account details"
        />

        <View className="bg-white rounded-2xl px-4 mb-5 border border-gray-100">
          {loadingProfile ? (
            <View className="py-8 items-center">
              <ActivityIndicator color={BLUE} />
              <Text className="text-gray-400 text-xs mt-2">
                Loading profile...
              </Text>
            </View>
          ) : profileError ? (
            <View className="py-6">
              <Text className="text-red-500 text-center text-sm">
                {profileError}
              </Text>
              <TouchableOpacity
                onPress={fetchAdminProfile}
                className="mt-3 items-center"
              >
                <Text className="text-blue-600 font-semibold text-sm">
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <ProfileRow
                icon={Mail}
                label="Email Address"
                value={profileData.email}
              />
              <ProfileRow
                icon={Phone}
                label="Phone Number"
                value={profileData.phone}
              />
              <ProfileRow
                icon={Briefcase}
                label="Position"
                value={profileData.position}
              />
              <ProfileRow
                icon={Building}
                label="Company"
                value={profileData.department}
              />
              <ProfileRow
                icon={MapPin}
                label="Address"
                value={profileData.address}
                last
              />
            </>
          )}
        </View>

        {/* Notifications */}
        <SectionHeader
          title="Notification Preferences"
          subtitle="Control how you receive updates"
        />

        <View className="bg-white rounded-2xl px-4 mb-5 border border-gray-100">
          <View className="flex-row items-center justify-between py-4 border-b border-gray-100">
            <View className="flex-row items-center flex-1">
              <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center">
                <Bell size={19} color={BLUE} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-gray-800 text-sm font-semibold">
                  All Notifications
                </Text>
                <Text className="text-gray-400 text-xs mt-1">
                  Enable or disable all notifications
                </Text>
              </View>
            </View>

            <Switch
              trackColor={{ false: "#E2E8F0", true: BLUE }}
              thumbColor="#FFFFFF"
              ios_backgroundColor="#E2E8F0"
              onValueChange={setNotificationsEnabled}
              value={notificationsEnabled}
            />
          </View>

          {notificationsEnabled && (
            <View className="py-1">
              <NotificationRow
                title="Email Notifications"
                subtitle="Receive updates through email"
                value={emailNotifications}
                onChange={setEmailNotifications}
              />

              <NotificationRow
                title="Push Notifications"
                subtitle="Receive alerts on your device"
                value={pushNotifications}
                onChange={setPushNotifications}
              />

              <NotificationRow
                title="Security Alerts"
                subtitle="Important account security updates"
                value={securityAlerts}
                onChange={setSecurityAlerts}
              />

              <NotificationRow
                title="Report Generation"
                subtitle="Get notified about generated reports"
                value={reportNotifications}
                onChange={setReportNotifications}
                last
              />
            </View>
          )}
        </View>

        {/* System Preferences */}
        <SectionHeader
          title="System Preferences"
          subtitle="Manage organization settings"
        />

        <View className="bg-white rounded-2xl mb-5 border border-gray-100 overflow-hidden">
          <SettingRow
            icon={Users}
            title="User Management"
            subtitle="Manage employees and user accounts"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("UserManagement")}}
          />

          <SettingRow
            icon={Building}
            title="Company Settings"
            subtitle="Manage company information"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("CompanySettings")}}
            last
          />
        </View>

        {/* Security & Privacy */}
        <SectionHeader
          title="Security & Privacy"
          subtitle="Protect your account and information"
        />

        <View className="bg-white rounded-2xl mb-5 border border-gray-100 overflow-hidden">
          <SettingRow
            icon={Lock}
            title="Security Settings"
            subtitle="Manage security preferences"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("SecuritySettings")}}
          />

          <SettingRow
            icon={Key}
            title="Password & Authentication"
            subtitle="Change password and authentication"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("AdminForgotPassword")}}
          />

          <SettingRow
            icon={Shield}
            title="Privacy Controls"
            subtitle="Manage privacy preferences"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("PrivacyControls")}}
            last
          />
        </View>

        {/* Support */}
        <SectionHeader
          title="Support & Information"
          subtitle="Help and application details"
        />

        <View className="bg-white rounded-2xl mb-5 border border-gray-100 overflow-hidden">
          <SettingRow
            icon={HelpCircle}
            title="Help & Support"
            subtitle="Get help with your account"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("HelpSupport")}}
          />

          <SettingRow
            icon={Info}
            title="About HRMaster Pro"
            subtitle="Application information"
            onPress={() =>{Haptics.selectionAsync(); navigation.navigate("AboutHRMasterPro")}}
            last
          />
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          className="flex-row items-center justify-center bg-white border border-red-100 rounded-2xl py-4 mb-5"
        >
          <View className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center">
            <LogOut size={19} color="#DC2626" />
          </View>

          <Text className="text-red-600 font-bold text-sm ml-3">
            Logout from Account
          </Text>
        </TouchableOpacity>

        <Text className="text-center text-gray-400 text-xs mb-2">
          HRMaster Pro • Admin Panel
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AdminSettings;
