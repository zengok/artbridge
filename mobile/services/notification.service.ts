import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import api from './api';

export const configureNotifications = () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    } as any),
  });

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('artbridge_notifications', {
      name: 'ArtBridge Bildirimleri',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1A5276',
    });
  }
};

export const requestPermissions = async (): Promise<boolean> => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  return finalStatus === 'granted';
};

export const registerForPushNotifications = async (): Promise<string | null> => {
  if (!Device.isDevice) {
    if (__DEV__) console.log('Must use physical device for Push Notifications');
    return null;
  }

  const hasPermission = await requestPermissions();
  if (!hasPermission) {
    console.log('Failed to get push token for push notification!');
    return null;
  }

  let token;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId 
      ?? Constants.easConfig?.projectId;
    
    token = (await Notifications.getExpoPushTokenAsync({
      projectId,
    })).data;
    
    // API'ye token'ı gönder
    await api.post('/device-tokens', {
      token,
      platform: Platform.OS,
      deviceName: Device.deviceName || 'Bilinmeyen Cihaz'
    });
    
    return token;
  } catch (error) {
    console.log('Error getting push token', error);
    return null;
  }
};

export const deregisterForPushNotifications = async (token: string) => {
  try {
    await api.delete('/device-tokens', {
      data: { token }
    });
  } catch (error) {
    console.log('Error deregistering push token', error);
  }
};

export const addNotificationListeners = (
  router: any,
  queryClient: any
) => {
  const notificationListener = Notifications.addNotificationReceivedListener(notification => {
    // Invalidate queries so that unread badge is updated immediately
    queryClient.invalidateQueries({ queryKey: ['unreadCount'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  });

  const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
    const data = response.notification.request.content.data;
    if (data?.screen) {
      router.push(data.screen);
    }
  });

  return {
    remove: () => {
      notificationListener.remove();
      responseListener.remove();
    }
  };
};
