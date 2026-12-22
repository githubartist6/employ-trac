import React, { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { Calendar, User } from "lucide-react-native";
import ReportForm from "../components/ReportForm";

const DailyReportScreen = () => {
  const [date, setDate] = useState(new Date().toLocaleDateString());

  // Mock user data
  const user = {
    name: "Alex Johnson",
    position: "Software Engineer",
    department: "Engineering",
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="bg-[#2196F3] pt-12 pb-6 px-4 rounded-b-3xl">
        <View className="flex-row justify-between items-center mb-4">
          <View>
            <Text className="text-white text-2xl font-bold">Daily Report</Text>
            <Text className="text-white text-opacity-80">
              Submit your daily work summary
            </Text>
          </View>
          <TouchableOpacity className="bg-white bg-opacity-20 p-2 rounded-full">
            <User size={24} color="white" />
          </TouchableOpacity>
        </View>

        <View className="bg-white rounded-2xl p-4 shadow-md">
          <View className="flex-row items-center mb-2">
            <Calendar size={20} color="#2196F3" />
            <Text className="text-[#212121] font-bold ml-2">{date}</Text>
          </View>
          <Text className="text-[#757575]">{user.position}</Text>
          <Text className="text-[#757575] text-sm">{user.department}</Text>
        </View>
      </View>

      {/* Report Form */}
      <ReportForm />
    </ScrollView>
  );
};

export default DailyReportScreen;
