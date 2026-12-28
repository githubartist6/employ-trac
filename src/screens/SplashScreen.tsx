
import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  StatusBar,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { NavigationProp } from "@react-navigation/native";
import { Users, CalendarCheck, BriefcaseBusiness, Building2, ArrowRight } from "lucide-react-native";

const SplashScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(35)).current;
  const iconScale = useRef(new Animated.Value(0.7)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Screen entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        friction: 5,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start();

    // Subtle icon pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const handleNext = () => {
    navigation.navigate("GetStarted" as never);
  };

  const handlePressIn = () => {
    Animated.spring(buttonScale, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(buttonScale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#3B82F6"
        barStyle="light-content"
      />

      {/* Decorative background circles */}
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />
      <View style={styles.circleThree} />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* HRMS Icon */}
        <Animated.View
          style={[
            styles.iconContainer,
            {
              transform: [
                { scale: Animated.multiply(iconScale, pulseAnim) },
              ],
            },
          ]}
        >
          <View style={styles.iconInner}>
            <Building2 size={55} color="#3B82F6" strokeWidth={1.8} />
          </View>
        </Animated.View>

        {/* Small feature icons */}
        <View style={styles.featureRow}>
          <View style={styles.featureIcon}>
            <Users size={21} color="white" />
          </View>
          <View style={styles.featureIcon}>
            <CalendarCheck size={21} color="white" />
          </View>
          <View style={styles.featureIcon}>
            <BriefcaseBusiness size={21} color="white" />
          </View>
        </View>

        {/* Welcome Text */}
        <Text style={styles.title}>Welcome to HRMS</Text>

        <Text style={styles.subtitle}>
          Your comprehensive Human Resource Management System
        </Text>

        <View style={styles.divider} />

        <Text style={styles.description}>
          Manage your workforce, track attendance, organize tasks
          and make your workplace smarter.
        </Text>

        {/* Next Button */}
        <Animated.View
          style={[
            styles.buttonWrapper,
            { transform: [{ scale: buttonScale }] },
          ]}
        >
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.9}
            onPress={handleNext}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
          >
            <Text style={styles.buttonText}>Get Started</Text>
            <ArrowRight size={21} color="#3B82F6" />
          </TouchableOpacity>
        </Animated.View>

        <Text style={styles.footerText}>
          SIMPLIFY YOUR WORKPLACE
        </Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#3B82F6",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  circleOne: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(255,255,255,0.07)",
    top: -100,
    right: -90,
  },

  circleTwo: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.06)",
    bottom: -60,
    left: -90,
  },

  circleThree: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    top: "18%",
    left: "8%",
  },

  content: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 28,
  },

  iconContainer: {
    width: 125,
    height: 125,
    borderRadius: 35,
    backgroundColor: "rgba(255,255,255,0.20)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 35,
  },

  iconInner: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
  },

  featureRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 28,
  },

  featureIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },

  title: {
    color: "white",
    fontSize: 34,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: -0.8,
    marginBottom: 14,
  },

  subtitle: {
    color: "rgba(255,255,255,0.90)",
    fontSize: 17,
    lineHeight: 26,
    textAlign: "center",
    paddingHorizontal: 10,
  },

  divider: {
    width: 48,
    height: 4,
    borderRadius: 5,
    backgroundColor: "white",
    marginVertical: 25,
  },

  description: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 14,
    lineHeight: 23,
    textAlign: "center",
    paddingHorizontal: 12,
    marginBottom: 40,
  },

  buttonWrapper: {
    width: "100%",
  },

  button: {
    height: 58,
    borderRadius: 16,
    backgroundColor: "white",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    elevation: 5,
    shadowColor: "#1E40AF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },

  buttonText: {
    color: "#3B82F6",
    fontSize: 17,
    fontWeight: "700",
  },

  footerText: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: 35,
  },
});

export default SplashScreen;