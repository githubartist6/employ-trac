
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  StatusBar,
  useWindowDimensions,
} from "react-native";

import { CommonActions, useNavigation } from "@react-navigation/native";
import { Eye, EyeOff, Mail, Lock } from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

const CORAL = "#0056b3";

const AdminLoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { width, height } = useWindowDimensions();

  const isSmallScreen = height < 700;
  const horizontalPadding = Math.min(Math.max(width * 0.075, 22), 36);

  const handleAdminLogin = async () => {
    if (loading) return;

    try {
      if (!email.trim() || !password.trim()) {
        Alert.alert("Error", "Please enter email and password");
        return;
      }

      setLoading(true);

      const response = await fetch(
        "https://employ-trac.onrender.com/admin/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const responseText = await response.text();

      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error("Invalid response received from server");
      }

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            "Login failed. Please check your credentials."
        );
      }

      const token = data?.token || data?.data?.token;
      const admin = data?.admin || data?.data?.admin;

      if (!token) {
        throw new Error("Authentication token not received");
      }

      await AsyncStorage.setItem("token", token);
      const adminId = admin?._id || admin?.id || data?.userId || data?.data?.userId;
      if (adminId) {
      await AsyncStorage.setItem("userId", String(adminId));
      }

      if (admin) {
        await AsyncStorage.setItem("admin", JSON.stringify(admin));
      }

      Alert.alert("Success", "Login successful!");

      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "AdminDashboard" }],
        })
      );
    } catch (error: any) {
      Alert.alert(
        "Login Error",
        error?.message || "Unable to connect to server"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-[#0056b3]">
      <StatusBar barStyle="light-content" backgroundColor={CORAL} />

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Header */}
          <View
            className="items-center justify-center px-5"
            style={{
              minHeight: isSmallScreen ? 175 : 220,
              paddingTop: isSmallScreen ? 25 : 40,
              paddingBottom: isSmallScreen ? 40 : 55,
            }}
          >
            <Text
              className="text-center font-black tracking-wide text-white"
              style={{ fontSize: width < 360 ? 27 : 32 }}
            >
              Welcome Back!
            </Text>

            <Text className="mt-2 text-center text-base text-blue-100">
              Sign in to continue
            </Text>
          </View>

          {/* Form Container */}
          <View
            className="flex-1 -mt-5 rounded-t-[40px] bg-white"
            style={{
              paddingHorizontal: horizontalPadding,
              paddingTop: isSmallScreen ? 28 : 40,
              paddingBottom: 30,
            }}
          >
            <Text
              className="font-extrabold text-gray-900"
              style={{ fontSize: width < 360 ? 25 : 28 }}
            >
              Admin Login
            </Text>

            <View className="mb-8 mt-2 h-1 w-12 rounded-full bg-[#0056b3]" />

            {/* Email */}
            <View className="mb-6 flex-row items-center border-b-2 border-blue-100 pb-3">
              <Mail size={20} color={CORAL} />

              <TextInput
                className="ml-3 h-11 flex-1 text-base text-gray-900"
                placeholder="Enter your email"
                placeholderTextColor="#a1a1aa"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                selectionColor={CORAL}
                editable={!loading}
                returnKeyType="next"
              />
            </View>

            {/* Password */}
            <View className="mb-6 flex-row items-center border-b-2 border-blue-100 pb-3">
              <Lock size={20} color={CORAL} />

              <TextInput
                className="ml-3 h-11 flex-1 text-base text-gray-900"
                placeholder="Enter password"
                placeholderTextColor="#a1a1aa"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                selectionColor={CORAL}
                editable={!loading}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={handleAdminLogin}
              />

              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                className="p-2"
                activeOpacity={0.7}
                disabled={loading}
              >
                {showPassword ? (
                  <EyeOff size={20} color={CORAL} />
                ) : (
                  <Eye size={20} color={CORAL} />
                )}
              </TouchableOpacity>
            </View>

            {/* Remember Me and Forgot Password */}
            <View className="mb-8 flex-row flex-wrap items-center justify-between gap-y-4">
              <TouchableOpacity
                className="flex-row items-center"
                onPress={() => setRememberMe(!rememberMe)}
                activeOpacity={0.7}
                disabled={loading}
              >
                <View
                  className={`mr-2.5 h-5 w-5 rounded-md border-2 border-[#0056b3] ${
                    rememberMe ? "bg-[#0056b3]" : "bg-white"
                  }`}
                >
                  {rememberMe && (
                    <Text className="text-center text-xs font-bold text-white">
                      ✓
                    </Text>
                  )}
                </View>

                <Text className="text-sm font-bold text-[#0056b3]">
                  Remember Me
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => navigation.navigate("AdminForgotPassword")}
                disabled={loading}
              >
                <Text className="text-sm font-semibold text-[#0056b3]">
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>

            {/* Login Button */}
            <TouchableOpacity
              className={`mb-5 min-h-[52px] flex-row items-center justify-center rounded-full bg-[#0056b3] py-3 ${
                loading ? "opacity-70" : ""
              }`}
              activeOpacity={0.8}
              onPress={handleAdminLogin}
              disabled={loading}
            >
              {loading ? (
                <View className="flex-row items-center">
                  <ActivityIndicator color="white" size="small" />
                  <Text className="ml-3 text-lg font-extrabold text-white">
                    Signing In...
                  </Text>
                </View>
              ) : (
                <Text className="text-xl font-extrabold tracking-wide text-white">
                  Login
                </Text>
              )}
            </TouchableOpacity>

            {/* OR Divider */}
            <View className="mb-4 flex-row items-center">
              <View className="h-px flex-1 bg-gray-200" />

              <Text className="mx-3 text-sm font-bold text-gray-500">
                OR
              </Text>

              <View className="h-px flex-1 bg-gray-200" />
            </View>

            {/* Employee Login */}
            <TouchableOpacity
              className="items-center rounded-full border-2 border-[#0056b3] bg-white py-3"
              activeOpacity={0.8}
              onPress={() => navigation.navigate("EmployeeLogin")}
              disabled={loading}
            >
              <Text className="text-lg font-extrabold text-[#0056b3]">
                Login as Employee
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default AdminLoginScreen;