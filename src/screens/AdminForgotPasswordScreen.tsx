
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  Dimensions,
} from "react-native";
import { ChevronLeft, Mail, ShieldCheck, LockKeyhole } from "lucide-react-native";

const { width } = Dimensions.get("window");

export default function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendCode = async () => {
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      Alert.alert("Email Required", "Please enter your registered email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        "https://employ-trac.onrender.com/admin/forgot-password",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: trimmedEmail }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        Alert.alert(
          "OTP Sent",
          data.message || "Verification code sent to your email.",
          [
            {
              text: "Continue",
              onPress: () =>
                navigation.navigate("AdminPasswordOtpVerification", {
                  email: trimmedEmail,
                }),
            },
          ]
        );
      } else {
        Alert.alert(
          "Unable to Send Code",
          data.message || "Failed to send verification code."
        );
      }
    } catch (error) {
      console.error("Forgot password error:", error);
      Alert.alert("Network Error", "Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F8FF" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back Button */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <ChevronLeft size={24} color="#1769D2" />
          </TouchableOpacity>

          {/* Illustration */}
          <View style={styles.illustrationContainer}>
            <View style={styles.outerCircle}>
              <View style={styles.innerCircle}>
                <LockKeyhole size={54} color="#1769D2" strokeWidth={1.7} />
              </View>
            </View>

            <View style={styles.smallIcon}>
              <Mail size={21} color="#FFFFFF" />
            </View>
          </View>

          {/* Heading */}
          <Text style={styles.title}>Forgot Password?</Text>

          <Text style={styles.subtitle}>
            No worries! It happens. Enter your registered email address and
            we'll send you a verification code to reset your password.
          </Text>

          {/* Form Card */}
          <View style={styles.formCard}>
            <Text style={styles.label}>Email Address</Text>

            <View style={styles.inputContainer}>
              <Mail size={20} color="#7A91AF" />
              <TextInput
                style={styles.input}
                placeholder="Enter your email address"
                placeholderTextColor="#9AA8B9"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                editable={!loading}
                returnKeyType="done"
                onSubmitEditing={handleSendCode}
              />
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.disabledButton]}
              onPress={handleSendCode}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.buttonText}>Send Verification Code</Text>
              )}
            </TouchableOpacity>

            <View style={styles.secureInfo}>
              <ShieldCheck size={17} color="#269B69" />
              <Text style={styles.secureText}>
                Your account information is secure
              </Text>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Remember your password?{" "}
            </Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.loginText}>Back to Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F8FF",
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: width < 360 ? 18 : 24,
    paddingTop: 12,
    paddingBottom: 30,
    justifyContent: "center",
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5EDFA",
    marginBottom: 20,
  },

  illustrationContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
    height: 145,
  },

  outerCircle: {
    width: 135,
    height: 135,
    borderRadius: 70,
    backgroundColor: "#E5EEFF",
    alignItems: "center",
    justifyContent: "center",
  },

  innerCircle: {
    width: 105,
    height: 105,
    borderRadius: 55,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#1769D2",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },

  smallIcon: {
    position: "absolute",
    right: "27%",
    bottom: 3,
    width: 40,
    height: 40,
    borderRadius: 22,
    backgroundColor: "#1769D2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#F5F8FF",
  },

  title: {
    fontSize: width < 360 ? 25 : 29,
    fontWeight: "800",
    color: "#17365F",
    textAlign: "center",
    marginBottom: 12,
  },

  subtitle: {
    fontSize: 14,
    color: "#718096",
    textAlign: "center",
    lineHeight: 23,
    marginBottom: 28,
    paddingHorizontal: 5,
  },

  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: width < 360 ? 17 : 22,
    borderWidth: 1,
    borderColor: "#E9EFF8",
    elevation: 4,
    shadowColor: "#193B68",
    shadowOpacity: 0.06,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 5 },
  },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#263B57",
    marginBottom: 10,
  },

  inputContainer: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F6F8FC",
    borderWidth: 1,
    borderColor: "#E5EAF2",
    borderRadius: 13,
    paddingHorizontal: 14,
    marginBottom: 22,
  },

  input: {
    flex: 1,
    height: "100%",
    marginLeft: 11,
    fontSize: 14,
    color: "#24364D",
    paddingVertical: 0,
  },

  button: {
    height: 54,
    backgroundColor: "#1769D2",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#1769D2",
    shadowOpacity: 0.2,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 4 },
  },

  disabledButton: {
    opacity: 0.7,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  secureInfo: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 19,
  },

  secureText: {
    fontSize: 12,
    color: "#718096",
    marginLeft: 7,
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 28,
  },

  footerText: {
    color: "#718096",
    fontSize: 13,
  },

  loginText: {
    color: "#1769D2",
    fontWeight: "700",
    fontSize: 13,
  },
});
