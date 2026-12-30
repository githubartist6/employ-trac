import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  StatusBar,
  Platform,
} from "react-native";
import {
  ChevronLeft,
  Users,
  CalendarCheck,
  BarChart3,
  FileText,
  ExternalLink,
  ChevronRight,
  Star,
  ShieldCheck,
  Globe,
  Heart,
  Code,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  violet: "#5B3BFF",
  blue: "#4F6BED",
  background: "#F4F6FC",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
};

const AboutHRMasterProScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const openLink = async (url: string) => {
    try {
      Haptics.selectionAsync();
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to Open", "Please try again later.");
    }
  };

  const handleRateApp = () => {
    Haptics.selectionAsync();
    Alert.alert(
      "Rate HRMaster Pro",
      "App Store / Play Store listing will be available soon."
    );
  };

  const features = [
    {
      icon: Users,
      title: "Employee Management",
      description: "Manage employee profiles and information.",
    },
    {
      icon: CalendarCheck,
      title: "Leave & Attendance",
      description: "Track attendance and manage leave requests.",
    },
    {
      icon: BarChart3,
      title: "Performance Analytics",
      description: "Monitor employee performance and activities.",
    },
    {
      icon: FileText,
      title: "Reports & Records",
      description: "Access important HR reports and records.",
    },
  ];

  const platformLabel = Platform.OS === "ios" ? "iOS" : "Android";

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.background }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.purple} />

      {/* Top Purple Inset Strip */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + 80,
          backgroundColor: COLORS.purple,
        }}
      />

      {/* Curved Purple Header */}
      <View
        className="px-5 pb-5"
        style={{
          paddingTop: insets.top + 12,
          backgroundColor: COLORS.purple,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          overflow: "hidden",
        }}
      >
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              navigation.goBack();
            }}
            activeOpacity={0.75}
            className="w-10 h-10 rounded-xl items-center justify-center"
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          >
            <ChevronLeft size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <View className="ml-3.5 flex-1">
            <Text className="text-xl font-bold text-white">
              About HRMaster Pro
            </Text>
            <Text
              className="text-xs mt-0.5"
              style={{ color: "rgba(255,255,255,0.85)" }}
            >
              Product overview, features & support
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        style={{ backgroundColor: COLORS.background }}
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {/* App Introduction */}
        <View
          className="bg-white rounded-2xl p-6 items-center mb-5"
          style={{
            borderWidth: 1,
            borderColor: COLORS.border,
            shadowColor: COLORS.navy,
            shadowOpacity: 0.05,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          <View
            className="w-20 h-20 rounded-3xl items-center justify-center mb-4"
            style={{ backgroundColor: COLORS.purple }}
          >
            <Users size={40} color="#FFFFFF" />
          </View>

          <Text className="text-2xl font-bold" style={{ color: COLORS.navy }}>
            HRMaster Pro
          </Text>

          <View
            className="px-3 py-1 rounded-full mt-2"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Text
              className="text-xs font-bold tracking-wider"
              style={{ color: COLORS.purple }}
            >
              VERSION 1.0.0
            </Text>
          </View>

          <Text
            className="text-center mt-4 leading-6 text-sm"
            style={{ color: COLORS.muted }}
          >
            Your complete Human Resource Management Solution. Simplifying
            employee management, attendance and workplace operations.
          </Text>

          <View
            className="flex-row items-center mt-5 px-4 py-2 rounded-full"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <ShieldCheck size={16} color={COLORS.purple} />
            <Text
              className="text-xs font-semibold ml-2"
              style={{ color: COLORS.navy }}
            >
              Smart HR Management
            </Text>
          </View>
        </View>

        {/* App Details */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <Text
            className="text-base font-bold mb-3"
            style={{ color: COLORS.text }}
          >
            App Information
          </Text>

          <View
            className="flex-row justify-between py-3 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Application
            </Text>
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.navy }}
            >
              HRMaster Pro
            </Text>
          </View>

          <View
            className="flex-row justify-between py-3 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Version
            </Text>
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.navy }}
            >
              1.0.0
            </Text>
          </View>

          <View className="flex-row justify-between py-3">
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Platform
            </Text>
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.navy }}
            >
              {platformLabel}
            </Text>
          </View>
        </View>

        {/* Features */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <Text className="text-base font-bold" style={{ color: COLORS.text }}>
            What You Can Do
          </Text>

          <Text className="text-xs mt-1 mb-3" style={{ color: COLORS.muted }}>
            Everything you need to manage your workforce.
          </Text>

          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <View
                key={feature.title}
                className="flex-row items-center py-3.5"
                style={
                  index !== features.length - 1
                    ? { borderBottomWidth: 1, borderColor: COLORS.border }
                    : undefined
                }
              >
                <View
                  className="w-11 h-11 rounded-xl items-center justify-center"
                  style={{ backgroundColor: COLORS.lavender }}
                >
                  <Icon size={21} color={COLORS.purple} />
                </View>

                <View className="flex-1 ml-3.5">
                  <Text
                    className="text-sm font-bold"
                    style={{ color: COLORS.text }}
                  >
                    {feature.title}
                  </Text>
                  <Text
                    className="text-xs mt-0.5"
                    style={{ color: COLORS.muted }}
                  >
                    {feature.description}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Links */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <Text
            className="text-base font-bold mb-2"
            style={{ color: COLORS.text }}
          >
            More Information
          </Text>

          <TouchableOpacity
            onPress={() => openLink("https://www.hrmasterpro.com")}
            activeOpacity={0.75}
            className="flex-row items-center py-3.5 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <View
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Globe size={19} color={COLORS.purple} />
            </View>
            <Text
              className="flex-1 text-sm font-semibold ml-3"
              style={{ color: COLORS.text }}
            >
              Visit Our Website
            </Text>
            <ExternalLink size={18} color={COLORS.muted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRateApp}
            activeOpacity={0.75}
            className="flex-row items-center py-3.5"
          >
            <View
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: "#F5F2FF" }}
            >
              <Star size={19} color={COLORS.violet} />
            </View>
            <Text
              className="flex-1 text-sm font-semibold ml-3"
              style={{ color: COLORS.text }}
            >
              Rate Our App
            </Text>
            <ChevronRight size={19} color={COLORS.muted} />
          </TouchableOpacity>
        </View>

        {/* Developer */}
        <View
          className="bg-white rounded-2xl p-5 mb-4"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View className="flex-row items-center">
            <View
              className="w-11 h-11 rounded-xl items-center justify-center"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Code size={21} color={COLORS.navy} />
            </View>

            <View className="ml-3.5 flex-1">
              <Text
                className="text-sm font-bold"
                style={{ color: COLORS.navy }}
              >
                Developed with Care
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
                HRMaster Pro Team
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View className="items-center py-4">
          <View className="flex-row items-center">
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Made with{" "}
            </Text>
            <Heart size={13} color={COLORS.purple} fill={COLORS.purple} />
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              {" "}
              for better HR management
            </Text>
          </View>

          <Text className="text-xs mt-2.5" style={{ color: COLORS.muted }}>
            © 2026 HRMaster Pro. All rights reserved.
          </Text>

          <Text className="text-xs mt-1.5" style={{ color: "#AEB6C6" }}>
            Version 1.0.0
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default AboutHRMasterProScreen;