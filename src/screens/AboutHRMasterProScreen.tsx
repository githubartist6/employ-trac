
import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
} from "react-native";
import {
  ChevronLeft,
  Info,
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
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const AboutHRMasterProScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to Open", "Please try again later.");
    }
  };

  const handleRateApp = () => {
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

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="flex-row items-center px-4 py-4 bg-white border-b border-gray-100">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="w-10 h-10 rounded-full bg-blue-50 items-center justify-center"
        >
          <ChevronLeft size={24} color="#2196F3" />
        </TouchableOpacity>

        <Text className="text-lg font-bold text-gray-800 ml-4">
          About HRMaster Pro
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
      >
        {/* App Introduction */}
        <View className="bg-white rounded-2xl p-6 items-center mb-5 shadow-sm">
          <View className="w-24 h-24 rounded-3xl bg-blue-600 items-center justify-center mb-4">
            <Users size={48} color="#FFFFFF" />
          </View>

          <Text className="text-2xl font-bold text-gray-900">
            HRMaster Pro
          </Text>

          <Text className="text-blue-600 font-semibold text-sm mt-2">
            VERSION 1.0.0
          </Text>

          <Text className="text-gray-500 text-center mt-4 leading-6">
            Your complete Human Resource Management Solution.
            Simplifying employee management, attendance and workplace
            operations.
          </Text>

          <View className="flex-row items-center mt-5 bg-blue-50 px-4 py-2 rounded-full">
            <ShieldCheck size={16} color="#2196F3" />
            <Text className="text-blue-700 text-xs font-semibold ml-2">
              Smart HR Management
            </Text>
          </View>
        </View>

        {/* App Details */}
        <View className="bg-white rounded-2xl p-5 mb-5 shadow-sm">
          <Text className="text-lg font-bold text-gray-800 mb-4">
            App Information
          </Text>

          <View className="flex-row justify-between py-3 border-b border-gray-100">
            <Text className="text-gray-500">Application</Text>
            <Text className="text-gray-800 font-semibold">
              HRMaster Pro
            </Text>
          </View>

          <View className="flex-row justify-between py-3 border-b border-gray-100">
            <Text className="text-gray-500">Version</Text>
            <Text className="text-gray-800 font-semibold">1.0.0</Text>
          </View>

          <View className="flex-row justify-between py-3">
            <Text className="text-gray-500">Platform</Text>
            <Text className="text-gray-800 font-semibold">
              Android
            </Text>
          </View>
        </View>

        {/* Features */}
        <View className="bg-white rounded-2xl p-5 mb-5 shadow-sm">
          <Text className="text-lg font-bold text-gray-800 mb-1">
            What You Can Do
          </Text>

          <Text className="text-sm text-gray-500 mb-4">
            Everything you need to manage your workforce.
          </Text>

          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <View
                key={feature.title}
                className={`flex-row items-center py-4 ${
                  index !== features.length - 1
                    ? "border-b border-gray-100"
                    : ""
                }`}
              >
                <View className="w-12 h-12 rounded-xl bg-blue-50 items-center justify-center">
                  <Icon size={23} color="#2196F3" />
                </View>

                <View className="flex-1 ml-4">
                  <Text className="text-gray-800 font-semibold">
                    {feature.title}
                  </Text>
                  <Text className="text-gray-500 text-xs mt-1">
                    {feature.description}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Links */}
        <View className="bg-white rounded-2xl p-5 mb-5 shadow-sm">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            More Information
          </Text>

          <TouchableOpacity
            onPress={() => openLink("https://www.hrmasterpro.com")}
            className="flex-row items-center py-4 border-b border-gray-100"
          >
            <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center">
              <Globe size={20} color="#2196F3" />
            </View>
            <Text className="flex-1 text-gray-800 font-medium ml-3">
              Visit Our Website
            </Text>
            <ExternalLink size={19} color="#9CA3AF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRateApp}
            className="flex-row items-center py-4"
          >
            <View className="w-10 h-10 rounded-xl bg-yellow-50 items-center justify-center">
              <Star size={20} color="#EAB308" />
            </View>
            <Text className="flex-1 text-gray-800 font-medium ml-3">
              Rate Our App
            </Text>
            <ChevronRight size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Developer */}
        <View className="bg-white rounded-2xl p-5 mb-5 shadow-sm">
          <View className="flex-row items-center">
            <View className="w-11 h-11 rounded-xl bg-purple-50 items-center justify-center">
              <Code size={22} color="#9333EA" />
            </View>

            <View className="ml-3 flex-1">
              <Text className="text-gray-800 font-semibold">
                Developed with Care
              </Text>
              <Text className="text-gray-500 text-xs mt-1">
                HRMaster Pro
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View className="items-center py-5">
          <View className="flex-row items-center">
            <Text className="text-gray-400 text-xs">
              Made with
            </Text>
            <Heart size={13} color="#EF4444" fill="#EF4444" />
            <Text className="text-gray-400 text-xs">
              for better HR management
            </Text>
          </View>

          <Text className="text-gray-400 text-xs mt-3">
            © 2026 HRMaster Pro. All rights reserved.
          </Text>

          <Text className="text-gray-300 text-xs mt-2">
            Version 1.0.0
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AboutHRMasterProScreen;
