
import { View, Text, TouchableOpacity } from "react-native";
import React from "react";
import {
  ChevronRight,
  HelpCircle,
  Shield,
} from "lucide-react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";

type RootStackParamList = {
  HolidayCalendarScreen: undefined;
  HelpSupport: undefined;
};

const SecurityAndPolicy = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  return (
    <View className="bg-white rounded-xl shadow-sm mb-6">
      <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
        <View className="flex-row items-center">
          <Shield size={20} color="#2196F3" className="mr-3" />
          <Text className="text-gray-800 text-medium font-semibold ml-2">
            Security & Privacy
          </Text>
        </View>
      </View>

      {/* Help & Support */}
      <TouchableOpacity
        className="flex-row items-center justify-between p-4"
        onPress={() => navigation.navigate("HelpSupport")}
      >
        <View className="flex-row items-center">
          <HelpCircle size={20} color="#2196F3" className="mr-3" />
          <Text className="text-gray-800 font-medium ml-2">
            Help & Support
          </Text>
        </View>
        <ChevronRight size={20} color="#9E9E9E" />
      </TouchableOpacity>

      {/* Holiday Calendar */}
      <TouchableOpacity
        className="flex-row items-center justify-between p-4"
        onPress={() => navigation.navigate("HolidayCalendarScreen")}
      >
        <View className="flex-row items-center">
          <HelpCircle size={20} color="#2196F3" className="mr-3" />
          <Text className="text-gray-800 font-medium ml-2">
            Holiday Calendar
          </Text>
        </View>
        <ChevronRight size={20} color="#9E9E9E" />
      </TouchableOpacity>
    </View>
  );
};

export default SecurityAndPolicy;