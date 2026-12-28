import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from "react-native";
import {
  ChevronRight,
  Bell,
  User,
  Shield,
  HelpCircle,
  Info,
  LogOut,
  Moon,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Users,
  Building,
  Lock,
  Key,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CommonActions } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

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

  const toggleNotifications = () =>
    setNotificationsEnabled((previousState) => !previousState);
  const toggleEmailNotifications = () =>
    setEmailNotifications((previousState) => !previousState);
  const togglePushNotifications = () =>
    setPushNotifications((previousState) => !previousState);
  const toggleSecurityAlerts = () =>
    setSecurityAlerts((previousState) => !previousState);
  const toggleReportNotifications = () =>
    setReportNotifications((previousState) => !previousState);

  const fetchAdminProfile = async () => {
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setProfileError("No authentication token found");
        return;
      }

      const res = await fetch(`https://employ-trac.onrender.com/admin/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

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

      // Fetch employee overview
      const overviewRes = await fetch(
        `https://employ-trac.onrender.com/admin/overview`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!overviewRes.ok) throw new Error(`Status ${overviewRes.status}`);

      const overviewBody = await overviewRes.json();
      const totalEmployees = overviewBody?.data?.totalEmployees || 0;

      // Fetch pending leaves count
      const pendingRes = await fetch(
        `https://employ-trac.onrender.com/admin/pending-leaves-count`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!pendingRes.ok) throw new Error(`Status ${pendingRes.status}`);

      const pendingBody = await pendingRes.json();
      const pendingLeaves = pendingBody?.data?.pendingLeaves || 0;

      // Calculate compliance (for demo, using a simple formula)
      const compliance =
        totalEmployees > 0
          ? Math.round(
              ((totalEmployees - pendingLeaves) / totalEmployees) * 100,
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
  Alert.alert(
    "Logout",
    "Are you sure you want to logout?",
    [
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
    ]
  );
};
  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Header */}
        <View className="bg-white p-6 rounded-3xl shadow-sm mb-6">
          <View className="items-center mb-4">
            <View className="w-24 h-24 rounded-full bg-blue-100 items-center justify-center mb-4">
              <User size={48} color="#2196F3" />
            </View>
            <Text className="text-2xl font-bold text-gray-800">
              {profileData.name}
            </Text>
            <Text className="text-gray-600 mt-1">{profileData.position}</Text>
            <Text className="text-gray-500 text-sm">
              {profileData.department}
            </Text>
          </View>

          <View className="flex-row justify-around pt-4 border-t border-gray-100">
            <View className="items-center">
              <Text className="text-lg font-semibold text-gray-800">
                {statsData.totalEmployees}
              </Text>
              <Text className="text-gray-500 text-sm">Employees</Text>
            </View>
            <View className="items-center">
              <Text className="text-lg font-semibold text-gray-800">
                {statsData.pendingLeaves}
              </Text>
              <Text className="text-gray-500 text-sm">Pending</Text>
            </View>
            <View className="items-center">
              <Text className="text-lg font-semibold text-gray-800">
                {statsData.compliance}%
              </Text>
              <Text className="text-gray-500 text-sm">Compliance</Text>
            </View>
          </View>
        </View>

       
        {/* Profile Information */}
<View className="bg-white rounded-xl shadow-sm mb-6">
  <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
    <View className="flex-row items-center">
      <User size={20} color="#2196F3" />
      <Text className="text-gray-800 font-medium ml-3">
        Profile Information
      </Text>
    </View>
    <ChevronRight size={20} color="#9E9E9E" />
  </View>

  <View className="p-4">
    {loadingProfile ? (
      <Text className="text-gray-500 text-center">
        Loading profile...
      </Text>
    ) : profileError ? (
      <Text className="text-red-500 text-center">
        {profileError}
      </Text>
    ) : (
      <>
        <View className="flex-row items-center mb-4">
          <Mail size={18} color="#9E9E9E" />
          <View className="ml-3 flex-1">
            <Text className="text-gray-400 text-xs">Email Address</Text>
            <Text className="text-gray-700 font-medium">
              {profileData.email}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center mb-4">
          <Phone size={18} color="#9E9E9E" />
          <View className="ml-3 flex-1">
            <Text className="text-gray-400 text-xs">Phone Number</Text>
            <Text className="text-gray-700 font-medium">
              {profileData.phone}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center mb-4">
          <Briefcase size={18} color="#9E9E9E" />
          <View className="ml-3 flex-1">
            <Text className="text-gray-400 text-xs">Position</Text>
            <Text className="text-gray-700 font-medium">
              {profileData.position}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center mb-4">
          <Building size={18} color="#9E9E9E" />
          <View className="ml-3 flex-1">
            <Text className="text-gray-400 text-xs">Company</Text>
            <Text className="text-gray-700 font-medium">
              {profileData.department}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center">
          <MapPin size={18} color="#9E9E9E" />
          <View className="ml-3 flex-1">
            <Text className="text-gray-400 text-xs">Address</Text>
            <Text className="text-gray-700 font-medium">
              {profileData.address}
            </Text>
          </View>
        </View>
      </>
    )}
  </View>
</View>

        {/* Notifications */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center">
              <Bell size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Notifications
              </Text>
            </View>
            <Switch
              trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
              thumbColor={notificationsEnabled ? "#FFFFFF" : "#F4F3F4"}
              ios_backgroundColor="#E0E0E0"
              onValueChange={toggleNotifications}
              value={notificationsEnabled}
            />
          </View>

          {notificationsEnabled && (
            <View className="p-4">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-gray-600">Email Notifications</Text>
                <Switch
                  trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
                  thumbColor={emailNotifications ? "#FFFFFF" : "#F4F3F4"}
                  ios_backgroundColor="#E0E0E0"
                  onValueChange={toggleEmailNotifications}
                  value={emailNotifications}
                />
              </View>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-gray-600">Push Notifications</Text>
                <Switch
                  trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
                  thumbColor={pushNotifications ? "#FFFFFF" : "#F4F3F4"}
                  ios_backgroundColor="#E0E0E0"
                  onValueChange={togglePushNotifications}
                  value={pushNotifications}
                />
              </View>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-gray-600">Security Alerts</Text>
                <Switch
                  trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
                  thumbColor={securityAlerts ? "#FFFFFF" : "#F4F3F4"}
                  ios_backgroundColor="#E0E0E0"
                  onValueChange={toggleSecurityAlerts}
                  value={securityAlerts}
                />
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-600">Report Generation</Text>
                <Switch
                  trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
                  thumbColor={reportNotifications ? "#FFFFFF" : "#F4F3F4"}
                  ios_backgroundColor="#E0E0E0"
                  onValueChange={toggleReportNotifications}
                  value={reportNotifications}
                />
              </View>
            </View>
          )}
        </View>

        {/* System Preferences */}
        <View className="bg-white rounded-xl shadow-sm mb-6">

          <TouchableOpacity onPress={() => navigation.navigate("UserManagement")}
           className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center">
              <Users size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                User Management
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>

          <TouchableOpacity  onPress={() => navigation.navigate("CompanySettings")}
           className="flex-row items-center justify-between p-4">
            <View className="flex-row items-center">
              <Building size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Company Settings
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>
        </View>

        {/* Security & Privacy */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <TouchableOpacity onPress={() => navigation.navigate("SecuritySettings")}
          className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center">
              <Lock size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Security Settings
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>

          <TouchableOpacity  onPress={() => navigation.navigate("AdminForgotPassword")} 
          className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center">
              <Key size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Password & Authentication
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navigation.navigate("PrivacyControls")}
          className="flex-row items-center justify-between p-4">
            <View className="flex-row items-center">
              <Shield size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Privacy Controls
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>
        </View>

        {/* Support & Information */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <TouchableOpacity onPress={() => navigation.navigate("HelpSupport")}
          className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center">
              <HelpCircle size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Help & Support
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => navigation.navigate("AboutHRMasterPro")}
          className="flex-row items-center justify-between p-4">
            <View className="flex-row items-center">
              <Info size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                About HRMaster Pro
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          className="flex-row items-center justify-center bg-white rounded-xl shadow-sm p-4 mb-8"
        >
          <LogOut size={20} color="#F44336" />
          <Text className="text-red-500 font-medium ml-3">Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AdminSettings;
