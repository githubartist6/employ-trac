
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StatusBar,
} from "react-native";

import { CommonActions, useNavigation } from "@react-navigation/native";
import { Eye, EyeOff, Mail, Lock, CheckCircle2 } from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

const CORAL = "#0056b3";

const EmployeeLoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  // Automatically navigate after successful login
  useEffect(() => {
    if (!loginSuccess) return;

    const timer = setTimeout(() => {
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: "EmployeeDashboard" }],
        })
      );
    }, 1000);

    return () => clearTimeout(timer);
  }, [loginSuccess, navigation]);

  const handleEmployeeLogin = async () => {
    if (loading || loginSuccess) return;

    if (!email.trim() || !password.trim()) {
      Alert.alert(
        "Missing Details",
        "Please enter your email and password."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "https://employ-trac.onrender.com/employee/login",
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || "Login failed. Please try again."
        );
      }

      if (!data?.success || !data?.data?.token) {
        throw new Error("Invalid login response from server");
      }

      await AsyncStorage.setItem("token", data.data.token);

      if (data.data.employee?._id) {
        await AsyncStorage.setItem(
          "userId",
          data.data.employee._id
        );
      }

      if (rememberMe) {
        await AsyncStorage.setItem("rememberMe", "true");
      } else {
        await AsyncStorage.removeItem("rememberMe");
      }

      // Show success message, then navigate automatically
      setLoginSuccess(true);

    } catch (error) {
      console.error("Employee Login Error:", error);

      Alert.alert(
        "Login Failed",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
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
        >
          {/* Header */}
          <View className="min-h-[230px] items-center justify-center px-5 pb-12 pt-10">
            <View className="mb-5 h-16 w-16 items-center justify-center rounded-2xl bg-white/15">
              <Lock size={30} color="#FFFFFF" />
            </View>

            <Text className="text-center text-[32px] font-extrabold tracking-wide text-white">
              Welcome Back!
            </Text>

            <Text className="mt-2 text-base text-blue-100">
              Sign in to continue
            </Text>
          </View>

          {/* Login Form */}
          <View className="flex-1 -mt-5 rounded-t-[40px] bg-white px-7 pb-10 pt-10">

            <Text className="text-[28px] font-extrabold text-gray-900">
              Employee Login
            </Text>

            <View className="mb-9 mt-2 h-1 w-12 rounded-full bg-[#0056b3]" />

            {/* Email */}
            <View className="mb-7 flex-row items-center border-b-2 border-blue-100 pb-3">
              <Mail size={21} color={CORAL} />

              <TextInput
                className="ml-3 h-11 flex-1 text-base text-gray-900"
                placeholder="Enter your email"
                placeholderTextColor="#9CA3AF"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                selectionColor={CORAL}
                editable={!loading && !loginSuccess}
                returnKeyType="next"
              />
            </View>

            {/* Password */}
            <View className="mb-7 flex-row items-center border-b-2 border-blue-100 pb-3">
              <Lock size={21} color={CORAL} />

              <TextInput
                className="ml-3 h-11 flex-1 text-base text-gray-900"
                placeholder="Enter password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                selectionColor={CORAL}
                editable={!loading && !loginSuccess}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={handleEmployeeLogin}
              />

              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                disabled={loading || loginSuccess}
                className="p-2"
              >
                {showPassword ? (
                  <EyeOff size={21} color={CORAL} />
                ) : (
                  <Eye size={21} color={CORAL} />
                )}
              </TouchableOpacity>
            </View>

            {/* Remember Me */}
            <TouchableOpacity
              className="mb-8 flex-row items-center self-start"
              onPress={() => setRememberMe(!rememberMe)}
              disabled={loading || loginSuccess}
              activeOpacity={0.7}
            >
              <View
                className={`mr-3 h-5 w-5 items-center justify-center rounded-md border-2 ${
                  rememberMe
                    ? "border-[#0056b3] bg-[#0056b3]"
                    : "border-[#0056b3] bg-white"
                }`}
              >
                {rememberMe && (
                  <Text className="text-xs font-bold text-white">✓</Text>
                )}
              </View>

              <Text className="text-[15px] font-bold text-[#0056b3]">
                Remember Me
              </Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              className={`mb-5 min-h-[54px] flex-row items-center justify-center rounded-full bg-[#0056b3] py-4 ${
                loading || loginSuccess ? "opacity-70" : ""
              }`}
              activeOpacity={0.8}
              onPress={handleEmployeeLogin}
              disabled={loading || loginSuccess}
            >
              {loading ? (
                <View className="flex-row items-center">
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text className="ml-3 text-lg font-extrabold text-white">
                    Signing In...
                  </Text>
                </View>
              ) : (
                <Text className="text-lg font-extrabold tracking-wide text-white">
                  Login
                </Text>
              )}
            </TouchableOpacity>

            {/* Success Message */}
            {loginSuccess && (
              <View className="mb-5 flex-row items-center rounded-2xl border border-green-200 bg-green-50 p-4">
                <CheckCircle2 size={27} color="#16A34A" />

                <View className="ml-3 flex-1">
                  <Text className="text-base font-bold text-green-800">
                    Login Successful!
                  </Text>
                  <Text className="mt-1 text-xs text-green-700">
                    Welcome back! Redirecting to dashboard...
                  </Text>
                </View>

                <ActivityIndicator size="small" color="#16A34A" />
              </View>
            )}

            {/* OR Divider */}
            <View className="mb-5 flex-row items-center">
              <View className="h-px flex-1 bg-gray-200" />

              <Text className="mx-4 text-sm font-bold text-gray-500">
                OR
              </Text>

              <View className="h-px flex-1 bg-gray-200" />
            </View>

            {/* Admin Login */}
            <TouchableOpacity
              className="items-center rounded-full border-2 border-[#0056b3] bg-white py-3.5"
              activeOpacity={0.8}
              onPress={() => navigation.navigate("AdminLogin")}
              disabled={loading || loginSuccess}
            >
              <Text className="text-lg font-extrabold text-[#0056b3]">
                Login as Admin
              </Text>
            </TouchableOpacity>

            {/* Footer */}
            <Text className="mt-8 text-center text-xs font-medium text-gray-400">
              Secure Employee Access
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default EmployeeLoginScreen;
