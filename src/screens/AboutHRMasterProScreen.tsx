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
  Code,
  Users,
  Star,
  ExternalLink,
  ChevronRight,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const AboutHRMasterProScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleOpenWebsite = () => {
    Linking.openURL("https://www.hrmasterpro.com");
  };

  const handleRateApp = () => {
    // This would typically open the app store
    Alert.alert("Rate App", "Redirect to app store");
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center px-4 py-4 bg-white border-b border-gray-200">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2196F3" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-800 ml-4">
          About HRMaster Pro
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        {/* App Info */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <View className="items-center mb-6">
            <View className="w-20 h-20 rounded-full bg-blue-100 items-center justify-center mb-4">
              <Info size={40} color="#2196F3" />
            </View>
            <Text className="text-2xl font-bold text-gray-800 mb-2">
              HRMaster Pro
            </Text>
            <Text className="text-gray-600 mb-2">Version 1.0.0</Text>
            <Text className="text-gray-500 text-center">
              Comprehensive Human Resource Management Solution
            </Text>
          </View>

          <View className="space-y-4">
            <View className="flex-row items-center justify-between py-2">
              <Text className="text-gray-600">Developed by</Text>
              <Text className="text-gray-800 font-medium">
                HRMaster Pro Inc.
              </Text>
            </View>
            <View className="flex-row items-center justify-between py-2">
              <Text className="text-gray-600">Release Date</Text>
              <Text className="text-gray-800 font-medium">January 2024</Text>
            </View>
            <View className="flex-row items-center justify-between py-2">
              <Text className="text-gray-600">Platform</Text>
              <Text className="text-gray-800 font-medium">iOS & Android</Text>
            </View>
          </View>
        </View>

        {/* Features */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Key Features
          </Text>

          <View className="space-y-3">
            <View className="flex-row items-center">
              <Users size={20} color="#2196F3" />
              <Text className="text-gray-800 ml-3">Employee Management</Text>
            </View>
            <View className="flex-row items-center">
              <Code size={20} color="#2196F3" />
              <Text className="text-gray-800 ml-3">
                Leave & Attendance Tracking
              </Text>
            </View>
            <View className="flex-row items-center">
              <Star size={20} color="#2196F3" />
              <Text className="text-gray-800 ml-3">Performance Analytics</Text>
            </View>
            <View className="flex-row items-center">
              <Info size={20} color="#2196F3" />
              <Text className="text-gray-800 ml-3">
                Comprehensive Reporting
              </Text>
            </View>
          </View>
        </View>

        {/* Links */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Links
          </Text>

          <TouchableOpacity
            onPress={handleOpenWebsite}
            className="flex-row items-center justify-between py-3"
          >
            <View className="flex-row items-center">
              <ExternalLink size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Visit Website
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRateApp}
            className="flex-row items-center justify-between py-3"
          >
            <View className="flex-row items-center">
              <Star size={20} color="#2196F3" />
              <Text className="text-gray-800 font-medium ml-3">
                Rate Our App
              </Text>
            </View>
            <ChevronRight size={20} color="#9E9E9E" />
          </TouchableOpacity>
        </View>

        {/* Copyright */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <Text className="text-center text-gray-500 text-sm">
            © 2024 HRMaster Pro Inc. All rights reserved.
          </Text>
          <Text className="text-center text-gray-400 text-xs mt-2">
            Made with ❤️ for better HR management
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AboutHRMasterProScreen;
