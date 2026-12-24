import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
  Alert,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";

const { width } = Dimensions.get("window");

const AdminPasswordOtpVerification = () => {
  const [otp, setOtp] = useState(["", "", "", ""]);
  const navigation = useNavigation();
  const route = useRoute();
  const { email } = route.params as { email: string };

  const refs = useRef<TextInput[]>([]);

  /**
   * Change OTP handler function.
   * @param {text} The text value of OTP input.
   * @param {index} The index of OTP input.
   * @description Change the OTP value at given index and focus the next input field if the input is valid and the index is less than 3.
   */
  const handleChange = (text: string, index: number) => {
    if (/^\d*$/.test(text)) {
      const newOtp = [...otp];
      newOtp[index] = text;
      setOtp(newOtp);
      if (text && index < 3 && (refs.current as TextInput[])[index + 1]) {
        (refs.current as TextInput[])[index + 1].focus();
      }
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton}>
        <Text style={styles.backButtonText}>{"<"}</Text>
      </TouchableOpacity>

      <Image
        source={{ uri: "https://i.imgur.com/1yX6QJc.png" }} // Replace with your image URL or local asset
        style={styles.image}
        resizeMode="contain"
      />

      <Text style={styles.title}>Enter OTP!</Text>
      <Text style={styles.subtitle}>Enter code shared on your email.</Text>

      <View style={styles.otpContainer}>
        {otp.map((value, index) => (
          <TextInput
            key={index}
            ref={(ref) => (refs[index] = ref)}
            style={[styles.otpBox, value ? styles.otpBoxActive : null]}
            keyboardType="number-pad"
            maxLength={1}
            value={value}
            onChangeText={(text) => handleChange(text, index)}
            textAlign="center"
          />
        ))}
      </View>

      <TouchableOpacity
        style={styles.verifyButton}
        onPress={async () => {
          const otpString = otp.join("");
          if (otpString.length !== 4) {
            Alert.alert("Error", "Please enter complete OTP");
            return;
          }

          try {
            const response = await fetch(
              `https://employ-trac.onrender.com/admin/verify-otp`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, otp: otpString }),
              }
            );

            const data = await response.json();

            if (response.ok) {
              Alert.alert("Success", data.message);
              navigation.navigate("AdminPasswordChange", { email });
            } else {
              Alert.alert("Error", data.message);
            }
          } catch (error) {
            console.error(error);
            Alert.alert("Error", "Network error. Please try again.");
          }
        }}
      >
        <Text style={styles.verifyButtonText}>Verify</Text>
      </TouchableOpacity>

      <View style={styles.resendContainer}>
        <Text style={styles.resendText}>Didn’t receive code? </Text>
        <TouchableOpacity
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
                Alert.alert("Success", "OTP resent to your email");
              } else {
                Alert.alert("Error", data.message);
              }
            } catch (error) {
              console.error(error);
              Alert.alert("Error", "Network error. Please try again.");
            }
          }}
        >
          <Text style={styles.resendLink}>Resend</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFD7DB",
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderColor: "#FF6F61",
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  backButtonText: {
    color: "#FF6F61",
    fontSize: 20,
    fontWeight: "bold",
  },
  image: {
    width: width * 0.7,
    height: width * 0.7,
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FF6F61",
    textAlign: "center",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: "#333",
    textAlign: "center",
    marginBottom: 20,
  },
  otpContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 40,
    marginBottom: 30,
  },
  otpBox: {
    width: 50,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FF6F61",
    fontSize: 22,
    color: "#FF6F61",
  },
  otpBoxActive: {
    backgroundColor: "#FFE4E3",
  },
  verifyButton: {
    backgroundColor: "#FF6F61",
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 40,
    marginBottom: 20,
  },
  verifyButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  resendContainer: {
    flexDirection: "row",
    justifyContent: "center",
  },
  resendText: {
    color: "#333",
    fontSize: 14,
  },
  resendLink: {
    color: "#FF6F61",
    fontSize: 14,
    fontWeight: "600",
  },
});

export default AdminPasswordOtpVerification;
