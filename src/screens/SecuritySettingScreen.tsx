import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
} from "react-native";
import {
  ChevronLeft,
  Shield,
  Lock,
  Eye,
  EyeOff,
  Smartphone,
  Save,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const SecuritySettingsScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [securityData, setSecurityData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    twoFactorEnabled: false,
    sessionTimeout: "30",
  });

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSavePassword = () => {
    if (securityData.newPassword !== securityData.confirmPassword) {
      Alert.alert("Error", "New passwords do not match!");
      return;
    }
    if (securityData.newPassword.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters long!");
      return;
    }
    // Here you would typically save the new password
    Alert.alert("Success", "Password changed successfully!");
    setSecurityData({
      ...securityData,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  const handleSaveSettings = () => {
    // Here you would typically save the security settings
    Alert.alert("Success", "Security settings saved successfully!");
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center px-4 py-4 bg-white border-b border-gray-200">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2196F3" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-800 ml-4">
          Security Settings
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Change Password */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Change Password
          </Text>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Current Password</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Lock size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={securityData.currentPassword}
                onChangeText={(text) =>
                  setSecurityData({ ...securityData, currentPassword: text })
                }
                placeholder="Enter current password"
                secureTextEntry={!showCurrentPassword}
              />
              <TouchableOpacity
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                {showCurrentPassword ? (
                  <EyeOff size={20} color="#9E9E9E" />
                ) : (
                  <Eye size={20} color="#9E9E9E" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">New Password</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Lock size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={securityData.newPassword}
                onChangeText={(text) =>
                  setSecurityData({ ...securityData, newPassword: text })
                }
                placeholder="Enter new password"
                secureTextEntry={!showNewPassword}
              />
              <TouchableOpacity
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? (
                  <EyeOff size={20} color="#9E9E9E" />
                ) : (
                  <Eye size={20} color="#9E9E9E" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View className="mb-6">
            <Text className="text-gray-600 mb-2">Confirm New Password</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Lock size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={securityData.confirmPassword}
                onChangeText={(text) =>
                  setSecurityData({ ...securityData, confirmPassword: text })
                }
                placeholder="Confirm new password"
                secureTextEntry={!showConfirmPassword}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeOff size={20} color="#9E9E9E" />
                ) : (
                  <Eye size={20} color="#9E9E9E" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleSavePassword}
            className="bg-blue-500 rounded-lg py-3 items-center"
          >
            <View className="flex-row items-center">
              <Save size={20} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-2">
                Change Password
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Two-Factor Authentication */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Smartphone size={24} color="#2196F3" />
              <View className="ml-3">
                <Text className="text-lg font-semibold text-gray-800">
                  Two-Factor Authentication
                </Text>
                <Text className="text-gray-600 text-sm">
                  Add an extra layer of security to your account
                </Text>
              </View>
            </View>
            <Switch
              value={securityData.twoFactorEnabled}
              onValueChange={(value) =>
                setSecurityData({ ...securityData, twoFactorEnabled: value })
              }
              trackColor={{ false: "#D1D5DB", true: "#2196F3" }}
              thumbColor={securityData.twoFactorEnabled ? "#FFFFFF" : "#F3F4F6"}
            />
          </View>
        </View>

        {/* Session Management */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Session Management
          </Text>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Auto Logout (minutes)</Text>
            <TextInput
              className="border border-gray-300 rounded-lg px-4 py-3 text-gray-800"
              value={securityData.sessionTimeout}
              onChangeText={(text) =>
                setSecurityData({ ...securityData, sessionTimeout: text })
              }
              placeholder="Enter timeout in minutes"
              keyboardType="numeric"
            />
          </View>

          <TouchableOpacity
            onPress={handleSaveSettings}
            className="bg-blue-500 rounded-lg py-3 items-center"
          >
            <View className="flex-row items-center">
              <Save size={20} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-2">
                Save Settings
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SecuritySettingsScreen;
