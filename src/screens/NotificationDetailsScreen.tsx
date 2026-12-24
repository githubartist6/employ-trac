import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { ArrowLeft, Bell, Calendar, FileText, User } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface NotificationDetail {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: any;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
}

const NotificationDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { notificationId } = route.params as { notificationId: string };
  const [notification, setNotification] = useState<NotificationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchNotificationDetail();
  }, []);

  const fetchNotificationDetail = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        Alert.alert('Error', 'No authentication token found. Please login again.');
        navigation.goBack();
        return;
      }

      const response = await fetch(
        `https://employ-trac.onrender.com/notifications/${notificationId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response status:', response.status, 'Response text:', errorText);
        if (response.status === 404) {
          throw new Error('Notification not found');
        } else if (response.status === 401) {
          throw new Error('Authentication failed. Please login again.');
        } else {
          throw new Error(`Failed to fetch notification details: ${response.status} ${errorText}`);
        }
      }

      const data = await response.json();
      setNotification(data);
    } catch (error) {
      console.error('Error fetching notification details:', error);
      Alert.alert('Error', 'Failed to load notification details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotificationDetail();
  };

  const getNotificationIcon = (type: string, metadata?: any) => {
    if (metadata?.status === 'approved') {
      return '✔️';
    } else if (metadata?.status === 'rejected') {
      return '❌';
    }
    return '🔔';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#2E7D32';
      case 'rejected':
        return '#C62828';
      default:
        return '#616161';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#1976D2" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notification Details</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1976D2" />
          <Text style={styles.loadingText}>Loading details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!notification) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#1976D2" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notification Details</Text>
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Notification not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <ArrowLeft size={24} color="#1976D2" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notification Details</Text>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Bell size={40} color="#fff" />
          </View>
          <Text style={styles.title}>{notification.title}</Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: notification.isRead ? '#4CAF50' : '#FF9800' },
            ]}
          >
            <Text style={styles.statusText}>
              {notification.isRead ? 'Read' : 'Unread'}
            </Text>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notification Information</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Type</Text>
              <Text style={styles.value}>{notification.type}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Status</Text>
              <Text
                style={[
                  styles.value,
                  { color: notification.isRead ? '#4CAF50' : '#FF9800' },
                ]}
              >
                {notification.isRead ? 'Read' : 'Unread'}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Message</Text>
            <View style={styles.messageBox}>
              <FileText size={20} color="#1976D2" />
              <Text style={styles.messageText}>{notification.message}</Text>
            </View>
          </View>

          {notification.metadata && Object.keys(notification.metadata).length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Additional Details</Text>
              {Object.entries(notification.metadata).map(([key, value]) => (
                <View key={key} style={styles.detailRow}>
                  <Text style={styles.label}>{key.charAt(0).toUpperCase() + key.slice(1)}</Text>
                  <Text style={styles.value}>{String(value)}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recipient</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Name</Text>
              <View style={styles.employeeInfo}>
                <Text style={[styles.value, { marginLeft: 6 }]}>
                  {notification.userId.name}
                </Text>
              </View>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value}>{notification.userId.email}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Timestamps</Text>
            <View style={styles.detailRow}>
              <Text style={styles.label}>Created On</Text>
              <Text style={styles.value}>{formatDate(notification.createdAt)}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E3F2FD',
  },
  headerBar: {
    backgroundColor: '#fff',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  backButton: {
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    backgroundColor: '#1976D2',
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    alignItems: 'center',
  },
  iconCircle: {
    backgroundColor: '#1565C0',
    padding: 20,
    borderRadius: 50,
    marginBottom: 16,
    shadowColor: '#0D47A1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: 1,
  },
  statusBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  detailsContainer: {
    padding: 20,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 18,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 6,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1565C0',
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomColor: '#E3F2FD',
    borderBottomWidth: 1,
  },
  label: {
    fontSize: 16,
    color: '#546E7A',
    flex: 1,
    fontWeight: '600',
  },
  value: {
    fontSize: 16,
    color: '#212121',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  messageBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E3F2FD',
    padding: 12,
    borderRadius: 12,
  },
  messageText: {
    fontSize: 16,
    color: '#37474F',
    marginLeft: 12,
    lineHeight: 22,
    flex: 1,
  },
  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#90A4AE',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    color: '#D32F2F',
  },
});

export default NotificationDetailsScreen;
