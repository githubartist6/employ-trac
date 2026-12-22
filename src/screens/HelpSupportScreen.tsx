import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import {
  ChevronLeft,
  HelpCircle,
  MessageCircle,
  Phone,
  Mail,
  Book,
  ExternalLink,
  FileText,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const HelpSupportScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handleContactSupport = () => {
    Linking.openURL("mailto:support@hrmasterpro.com");
  };

  const handleCallSupport = () => {
    Linking.openURL("tel:+15559876543");
  };

  const handleOpenFAQ = () => {
    Linking.openURL("https://www.hrmasterpro.com/faq");
  };

  const handleOpenUserGuide = () => {
    Linking.openURL("https://www.hrmasterpro.com/user-guide");
  };

  const handleOpenCommunity = () => {
    Linking.openURL("https://community.hrmasterpro.com");
  };

  const faqs = [
    {
      question: "How do I add a new employee?",
      answer:
        "Go to Employee Management > Add Employee and fill in the required details.",
    },
    {
      question: "How to generate reports?",
      answer:
        "Navigate to Analytics > Reports and select the type of report you need.",
    },
    {
      question: "How to reset my password?",
      answer: "Go to Settings > Security Settings > Change Password.",
    },
  ];

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center px-4 py-4 bg-white border-b border-gray-200">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2196F3" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-800 ml-4">
          Help & Support
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Contact Support */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <View className="p-4 border-b border-gray-100">
            <Text className="text-lg font-semibold text-gray-800">
              Contact Support
            </Text>
          </View>

          <View className="p-4">
            <TouchableOpacity
              onPress={handleCallSupport}
              className="flex-row items-center justify-between mb-4"
            >
              <View className="flex-row items-center">
                <Phone size={20} color="#2196F3" />
                <Text className="text-gray-800 font-medium ml-3">
                  Call Support
                </Text>
              </View>
              <Text className="text-gray-600">+1 (555) 987-6543</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleContactSupport}
              className="flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <Mail size={20} color="#2196F3" />
                <Text className="text-gray-800 font-medium ml-3">
                  Email Support
                </Text>
              </View>
              <Text className="text-gray-600">support@hrmasterpro.com</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Resources */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <View className="p-4 border-b border-gray-100">
            <Text className="text-lg font-semibold text-gray-800">
              Resources
            </Text>
          </View>

          <View className="p-4">
            <TouchableOpacity
              onPress={handleOpenFAQ}
              className="flex-row items-center justify-between mb-4"
            >
              <View className="flex-row items-center">
                <HelpCircle size={20} color="#2196F3" />
                <Text className="text-gray-800 font-medium ml-3">
                  Frequently Asked Questions
                </Text>
              </View>
              <ExternalLink size={20} color="#9E9E9E" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenUserGuide}
              className="flex-row items-center justify-between mb-4"
            >
              <View className="flex-row items-center">
                <Book size={20} color="#2196F3" />
                <Text className="text-gray-800 font-medium ml-3">
                  User Guide
                </Text>
              </View>
              <ExternalLink size={20} color="#9E9E9E" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleOpenCommunity}
              className="flex-row items-center justify-between"
            >
              <View className="flex-row items-center">
                <MessageCircle size={20} color="#2196F3" />
                <Text className="text-gray-800 font-medium ml-3">
                  Community Forum
                </Text>
              </View>
              <ExternalLink size={20} color="#9E9E9E" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick FAQs */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <View className="p-4 border-b border-gray-100">
            <Text className="text-lg font-semibold text-gray-800">
              Quick FAQs
            </Text>
          </View>

          <View className="p-4">
            {faqs.map((faq, index) => (
              <View key={index} className="mb-4 last:mb-0">
                <Text className="text-gray-800 font-medium mb-2">
                  {faq.question}
                </Text>
                <Text className="text-gray-600 text-sm">{faq.answer}</Text>
                {index < faqs.length - 1 && (
                  <View className="h-px bg-gray-200 mt-4" />
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Support Hours */}
        <View className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <View className="flex-row items-center mb-4">
            <FileText size={24} color="#2196F3" />
            <Text className="text-lg font-semibold text-gray-800 ml-3">
              Support Hours
            </Text>
          </View>

          <View className="space-y-2">
            <Text className="text-gray-600">
              Monday - Friday: 9:00 AM - 6:00 PM
            </Text>
            <Text className="text-gray-600">Saturday: 10:00 AM - 4:00 PM</Text>
            <Text className="text-gray-600">Sunday: Closed</Text>
          </View>

          <Text className="text-gray-500 text-sm mt-4">
            Response time: Within 24 hours for email support
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HelpSupportScreen;
