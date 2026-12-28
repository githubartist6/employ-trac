import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Alert,
} from "react-native";
import { CommonActions } from "@react-navigation/native";
import { Eye, EyeOff, Mail, Lock } from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";

const EmployeeLoginScreen = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleEmployeeLogin = async () => {
  try {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please enter email and password");
      return;
    }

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
        data?.message || data?.error || "Login failed"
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

    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: "EmployeeDashboard" }],
      })
    );

  } catch (error) {
    console.error("Employee Login Error:", error);

    Alert.alert(
      "Login Error",
      error instanceof Error
        ? error.message
        : "An unknown error occurred"
    );
  }
};

  return (
    <View style={styles.container}>
      <View style={styles.topWave}>
        <View style={styles.wavePattern} />
        <Text style={styles.welcomeText}>Welcome Back!</Text>
        <Text style={styles.subWelcomeText}>Sign in to continue</Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.title}>Employee Login</Text>
        <View style={styles.underline} />

        <View style={styles.inputWrapper}>
          <Mail size={20} color="#0056b3" style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#a1a1aa"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            selectionColor="#0056b3"
          />
        </View>

        <View style={styles.inputWrapper}>
          <Lock size={20} color="#0056b3" style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder="Enter password"
            placeholderTextColor="#a1a1aa"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            selectionColor="#0056b3"
          />
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
            activeOpacity={0.7}
          >
            {showPassword ? (
              <EyeOff size={20} color="#0056b3" />
            ) : (
              <Eye size={20} color="#0056b3" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.optionsRow}>
          <TouchableOpacity
            style={styles.rememberMeWrapper}
            onPress={() => setRememberMe(!rememberMe)}
            activeOpacity={0.7}
          >
            <View
              style={[styles.checkbox, rememberMe && styles.checkboxChecked]}
            />
            <Text style={styles.rememberMeText}>Remember Me</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.loginButton}
          activeOpacity={0.8}
          onPress={handleEmployeeLogin}
        >
          <Text style={styles.loginButtonText}>Login</Text>
        </TouchableOpacity>

        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.employeeButton}
          activeOpacity={0.8}
          onPress={() => navigation.navigate("AdminLogin")}
        >
          <Text style={styles.employeeButtonText}>Login as Admin</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const CORAL = "#0056b3";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: CORAL,
  },
  topWave: {
    flex: 1,
    backgroundColor: CORAL,
    borderBottomLeftRadius: 50,
    borderBottomRightRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  wavePattern: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: CORAL,
    opacity: 0.9,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: "900",
    color: "white",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  subWelcomeText: {
    fontSize: 16,
    color: "rgba(255,255,255,0.85)",
  },
  formContainer: {
    flex: 2,
    backgroundColor: "white",
    borderTopLeftRadius: 50,
    borderTopRightRadius: 50,
    paddingHorizontal: 32,
    paddingTop: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 6,
  },
  underline: {
    height: 4,
    width: 50,
    backgroundColor: CORAL,
    marginBottom: 28,
    borderRadius: 3,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#dbeafe",
    marginBottom: 28,
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: Platform.OS === "ios" ? 44 : 48,
    fontSize: 16,
    color: "#111827",
    paddingVertical: 0,
  },
  eyeIcon: {
    padding: 6,
  },
  optionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 36,
  },
  rememberMeWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: CORAL,
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: CORAL,
  },
  rememberMeText: {
    color: CORAL,
    fontWeight: "700",
    fontSize: 15,
  },
  loginButton: {
    backgroundColor: CORAL,
    borderRadius: 30,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 10,
    shadowColor: CORAL,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 10,
  },
  loginButtonText: {
    color: "white",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 1,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e2e8f0",
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "700",
  },
  employeeButton: {
    borderWidth: 2,
    borderColor: CORAL,
    borderRadius: 30,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "white",
    shadowColor: CORAL,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  employeeButtonText: {
    color: CORAL,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
});

export default EmployeeLoginScreen;
