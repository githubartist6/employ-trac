import { ChevronLeft } from "lucide-react-native";
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  SafeAreaView,
} from "react-native";
export default function ForgotPasswordScreen({ navigation }: any) {
  const [email, setEmail] = useState("");

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backButtonText}>
          <ChevronLeft color="#0056b3" strokeWidth={1} />
        </Text>
      </TouchableOpacity>

      {/* <Image
        source={{
          uri: "https://cdn-icons-png.flaticon.com/512/3064/3064197.png",
        }}
        style={styles.image}
        resizeMode="contain"
      /> */}

      <Text style={styles.title}>Forgot Password?</Text>
      <Text style={styles.subtitle}>
        Don’t worry, It happens! Please enter registered email.
      </Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter email"
        placeholderTextColor="#bcbcbc"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />

      <TouchableOpacity
        style={styles.button}
        onPress={async () => {
          try {
            const response = await fetch(
              `https://employ-trac.onrender.com/admin/forgot-password`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ email }),
              }
            );

            const data = await response.json();

            if (response.ok) {
              alert(data.message);
              navigation.navigate("AdminPasswordOtpVerification", { email });
            } else {
              alert(data.message || "Failed to send OTP");
            }
          } catch (error) {
            console.error(error);
            alert("Network error. Please try again.");
          }
        }}
      >
        <Text style={styles.buttonText}>Send Code</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff4f3",
    padding: 20,
    borderRadius: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderColor: "#0056b3",
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 20,
  },
  backButtonText: {
    color: "#0056b3",
    fontSize: 20,
    lineHeight: 20,
  },
  image: {
    width: "100%",
    height: 200,
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0056b3",
    marginBottom: 8,
    alignContent: "center",
    textAlign: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#000",
    marginBottom: 20,
    textAlign: "center",
    justifyContent: "center",
    alignContent: "center",
  },
  label: {
    fontWeight: "600",
    fontSize: 14,
    color: "#000",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#f2f2f2",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 30,
    color: "#000",
  },
  button: {
    backgroundColor: "#0056b3",
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
