import React, { useState, useEffect } from 'react';
import type { User, StoredUser, CropInfo, Order, Notification, SavedDiagnosis, DiagnosisResult, TreatmentProduct, DiseaseInfo } from './types';
import { UserRole } from './types';
import { initialUsers, mockCropInfo, mockProducts, mockOrders, mockNotifications, getRegionNotifications } from './data/mockData';

import Header from './components/Header';
import BottomNavBar from './components/BottomNavBar';
import AuthScreen from './screens/AuthScreen';
import SplashScreen from './screens/SplashScreen';
import HomeScreen from './screens/HomeScreen';
import FarmerScreen from './screens/FarmerScreen';
import ShopScreen from './screens/ShopScreen';
import ChatBotScreen from './screens/ChatBotScreen';
import ProfileScreen from './screens/ProfileScreen';
import TipsScreen from './screens/TipsScreen';
import DiseaseInfoScreen from './screens/DiseaseInfoScreen';
import CropInfoScreen from './screens/CropInfoScreen';
import MerchantScreen from './screens/MerchantScreen';
import NotificationsScreen from './screens/NotificationsScreen';
import HistoryScreen from './screens/HistoryScreen';
import AdminScreen from './screens/AdminScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import Modal from './components/Modal';

// --- MAIN APP COMPONENT ---
const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  const [users, setUsers] = useState<{ [key: string]: StoredUser }>(initialUsers);
  const [user, setUser] = useState<User | null>(null);
  const [activeScreen, setActiveScreen] = useState('auth');
  const [viewingCrop, setViewingCrop] = useState<CropInfo | null>(null);
  const [products, setProducts] = useState<TreatmentProduct[]>(mockProducts);
  const [crops, setCrops] = useState<CropInfo[]>(mockCropInfo);
  const [diseases, setDiseases] = useState<DiseaseInfo[]>([]);
  const [orders, setOrders] = useState<Order[]>(mockOrders);
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);
  const [savedDiagnoses, setSavedDiagnoses] = useState<SavedDiagnosis[]>([]);
  const [language, setLanguage] = useState<'en' | 'ar'>('ar');
  const [modalMessage, setModalMessage] = useState<{
    title: string;
    message: string;
    confirmText?: string;
    onConfirm?: () => void;
  } | null>(null);

  useEffect(() => {
    const splashTimer = setTimeout(() => setShowSplash(false), 2000);
    
    // For testing/restart: Clear onboarding status to show it again
    localStorage.removeItem('hasSeenOnboarding'); 
    
    // Check onboarding status
    const seen = localStorage.getItem('hasSeenOnboarding');
    setHasSeenOnboarding(seen === 'true');
    
    // If not seen, we should ensure it's false (not null) so it renders
    if (seen !== 'true') {
        setHasSeenOnboarding(false);
    }
    
    return () => clearTimeout(splashTimer);
  }, []);

  const handleFinishOnboarding = () => {
    localStorage.setItem('hasSeenOnboarding', 'true');
    setHasSeenOnboarding(true);
  };

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.body.className = language === 'ar' ? 'font-cairo' : 'font-sans';
  }, [language]);
  
  const screenTitles = {
    en: {
        home: 'Home',
        farmer: 'AI Diagnosis',
        shop: 'Agri-Store',
        chat: 'AI Assistant',
        profile: 'Profile',
        tips: 'Farming Tips',
        diseases: 'Disease Info',
        cropInfo: 'Crop Information',
        notifications: 'Notifications',
        merchant: 'Merchant Dashboard',
        history: 'Diagnosis History',
    },
    ar: {
        home: 'الرئيسية',
        farmer: 'التشخيص بالذكاء الاصطناعي',
        shop: 'المتجر الزراعي',
        chat: 'المساعد الذكي',
        profile: 'الملف الشخصي',
        tips: 'نصائح زراعية',
        diseases: 'دليل الأمراض',
        cropInfo: 'معلومات المحصول',
        notifications: 'الإشعارات',
        merchant: 'لوحة تحكم التاجر',
        history: 'سجل التشخيص',
    }
  };

  const handleNavigate = (screen: string, payload?: any) => {
      const restrictedForGuest = ['farmer', 'shop', 'notifications', 'history'];
      if (user?.role === UserRole.GUEST && restrictedForGuest.includes(screen)) {
          setModalMessage({
              title: language === 'ar' ? 'ميزة للمسجلين فقط' : 'Registered Users Only',
              message: language === 'ar' ? 'يجب عليك تسجيل الدخول للمتابعة.' : 'You must log in to continue.',
              confirmText: language === 'ar' ? 'تسجيل الدخول' : 'Login',
              onConfirm: () => {
                  setModalMessage(null);
                  handleLogout();
              }
          });
          return;
      }
      
      if (screen === 'cropInfo' && payload?.cropId) {
          const crop = mockCropInfo.find(c => c.id === payload.cropId);
          if (crop) {
              setViewingCrop(crop);
              setActiveScreen('cropInfo');
          }
      } else {
          setViewingCrop(null);
          setActiveScreen(screen);
      }
  };

  const handleBack = () => {
    handleNavigate('home');
  };

  const handleLogin = (username: string, password?: string) => {
    if (username === 'guest') {
      setUser({ id: 'guest', name: 'ضيف', username: 'guest', role: UserRole.GUEST });
      handleNavigate('home');
      return;
    }
    const foundUser = users[username];
    if (foundUser && foundUser.password === password) {
      if (foundUser.isSuspended) {
          alert(language === 'ar' ? "هذا الحساب موقوف حالياً. يرجى التواصل مع الإدارة." : "This account is currently suspended. Please contact administration.");
          return;
      }
      const { password: _password, ...userToSet } = foundUser;
      setUser(userToSet);
      handleNavigate('home');
    } else {
      alert(language === 'ar' ? "اسم المستخدم أو كلمة المرور غير صحيحة!" : "Invalid username or password!");
    }
  };
  
  const handleRegister = (newUser: Omit<StoredUser, 'id'>) => {
      if (users[newUser.username]) {
          alert(language === 'ar' ? 'اسم المستخدم موجود بالفعل!' : 'Username already exists!');
          return;
      }
      const newId = `user${Object.keys(users).length + 1}`;
      const userToStore: StoredUser = { 
          ...newUser, 
          id: newId,
          verificationStatus: newUser.role === UserRole.MERCHANT ? 'none' : undefined,
          isVerified: newUser.role === UserRole.MERCHANT ? false : undefined
      };

      setUsers(prevUsers => ({ ...prevUsers, [newUser.username]: userToStore }));
      const { password: _password, ...userToSet } = userToStore;
      setUser(userToSet);

      // Generate region-based notifications for the new user
      if (newUser.region && newUser.role === UserRole.FARMER) {
        const regionNotifications = getRegionNotifications(newUser.region);
        const newNotifsWithIds = regionNotifications.map(n => ({
            ...n,
            userId: newId,
            id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        })) as Notification[];
        setNotifications(prev => [...newNotifsWithIds, ...prev]);
      }

      handleNavigate('home');
  };

  const handleLogout = () => {
    setUser(null);
    setActiveScreen('auth');
  };
  
  const handleSaveDiagnosis = (image: string, result: DiagnosisResult) => {
      if (!user || user.role !== UserRole.FARMER) return;
      const newDiagnosis: SavedDiagnosis = {
        id: `diag_${Date.now()}`,
        userId: user.id,
        image,
        result,
        savedAt: new Date().toISOString(),
      };
      setSavedDiagnoses(prev => [newDiagnosis, ...prev]);
  };

  const handlePlaceOrder = (productId: string, quantity: number) => {
    if (!user || user.role !== UserRole.FARMER) return;

    const newOrder: Order = {
        id: `order${Date.now()}`,
        productId,
        quantity,
        farmerId: user.id,
        status: 'pending'
    };
    setOrders(prevOrders => [...prevOrders, newOrder]);
    
    // Add notification for merchant
    const product = products.find(p => p.id === productId);
    if (product && product.merchantId) {
         const newNotification: Notification = {
            id: `notif_${Date.now()}`,
            userId: product.merchantId,
            type: 'order',
            title: language === 'ar' ? 'لديك طلب جديد!' : 'New Order Received!',
            message: language === 'ar' ? `قام المزارع ${user.name} بطلب منتج "${product.name}" بكمية ${quantity}.` : `Farmer ${user.name} has ordered ${quantity} of "${product.name}".`,
            isRead: false,
            createdAt: new Date().toISOString()
        };
        setNotifications(prev => [newNotification, ...prev]);
    }
  };

  const handleSuspendUser = (userId: string) => {
    setUsers(prev => {
        const updated = { ...prev };
        const username = Object.keys(updated).find(key => updated[key].id === userId);
        if (username) {
            updated[username] = { ...updated[username], isSuspended: !updated[username].isSuspended };
        }
        return updated;
    });
  };

  const handleAddCrop = (cropData: Omit<CropInfo, 'id'>) => {
    const newCrop: CropInfo = { ...cropData, id: `crop_${Date.now()}` };
    setCrops(prev => [...prev, newCrop]);
  };

  const handleEditCrop = (id: string, cropData: Partial<CropInfo>) => {
    setCrops(prev => prev.map(c => c.id === id ? { ...c, ...cropData } : c));
  };

  const handleDeleteCrop = (id: string) => {
    setCrops(prev => prev.filter(c => c.id !== id));
  };

  const handleAddDisease = (diseaseData: Omit<DiseaseInfo, 'id'>) => {
    const newDisease: DiseaseInfo = { ...diseaseData, id: `disease_${Date.now()}` };
    setDiseases(prev => [...prev, newDisease]);
  };

  const handleEditDisease = (id: string, diseaseData: Partial<DiseaseInfo>) => {
    setDiseases(prev => prev.map(d => d.id === id ? { ...d, ...diseaseData } : d));
  };

  const handleDeleteDisease = (id: string) => {
    setDiseases(prev => prev.filter(d => d.id !== id));
  };

  const handleUpdateProductStatus = (productId: string, status: 'approved' | 'rejected') => {
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, status } : p));
    
    const product = products.find(p => p.id === productId);
    if (product) {
        handleAddNotification({
            userId: product.merchantId,
            type: status === 'approved' ? 'info' : 'alert',
            title: status === 'approved' ? (language === 'ar' ? 'تم قبول المنتج' : 'Product Approved') : (language === 'ar' ? 'تم رفض المنتج' : 'Product Rejected'),
            message: status === 'approved' 
                ? (language === 'ar' ? `تم قبول منتجك "${product.name}" وهو متاح الآن في المتجر.` : `Your product "${product.name}" has been approved and is now live.`)
                : (language === 'ar' ? `عذراً، تم رفض منتجك "${product.name}". يرجى مراجعة الوصف والصورة.` : `Sorry, your product "${product.name}" was rejected. Please review the description and image.`),
        });
    }
  };

  const handleSendMessage = (userId: string, message: string) => {
    handleAddNotification({
      userId,
      title: language === 'ar' ? 'رسالة من الإدارة' : 'Message from Admin',
      message,
      type: 'info',
    });
    alert(language === 'ar' ? 'تم إرسال الرسالة بنجاح' : 'Message sent successfully');
  };

  const handleApproveMerchant = (userId: string) => {
    setUsers(prev => {
        const updated = { ...prev };
        const username = Object.keys(updated).find(key => updated[key].id === userId);
        if (username) {
            updated[username] = { ...updated[username], isVerified: true, verificationStatus: 'verified' };
            
            // Notify merchant
            handleAddNotification({
                userId: updated[username].id,
                type: 'info',
                title: language === 'ar' ? 'تم توثيق حسابك!' : 'Account Verified!',
                message: language === 'ar' ? 'تهانينا! تم توثيق حسابك بنجاح. يمكنك الآن البدء في رفع منتجاتك.' : 'Congratulations! Your account has been verified. You can now start uploading products.',
            });
        }
        return updated;
    });
    // If current user is the merchant
    if (user?.id === userId) {
        setUser(prev => prev ? { ...prev, isVerified: true, verificationStatus: 'verified' } : null);
    }
  };

  const handleRejectMerchant = (userId: string) => {
    setUsers(prev => {
        const updated = { ...prev };
        const username = Object.keys(updated).find(key => updated[key].id === userId);
        if (username) {
            updated[username] = { ...updated[username], isVerified: false, verificationStatus: 'rejected' };
            
            // Notify merchant
            handleAddNotification({
                userId: updated[username].id,
                type: 'alert',
                title: language === 'ar' ? 'تم رفض طلب التوثيق' : 'Verification Rejected',
                message: language === 'ar' ? 'عذراً، تم رفض طلب التوثيق الخاص بك. يرجى التأكد من الوثائق المرفوعة وإعادة المحاولة.' : 'Sorry, your verification request was rejected. Please check your documents and try again.',
            });
        }
        return updated;
    });
  };

  const handleDeleteUser = (userId: string) => {
    setUsers(prev => {
        const updated = { ...prev };
        const username = Object.keys(updated).find(key => updated[key].id === userId);
        if (username) {
            delete updated[username];
        }
        return updated;
    });
  };

  const handleUploadVerification = (idCard: string, register: string) => {
    if (!user || user.role !== UserRole.MERCHANT) return;
    
    const updatedUser = { ...user, idCardImage: idCard, commercialRegisterImage: register, verificationStatus: 'pending' as const };
    setUser(updatedUser);
    
    const userInDb = users[user.username];
    if (userInDb) {
        const updatedUserInDb = { ...userInDb, idCardImage: idCard, commercialRegisterImage: register, verificationStatus: 'pending' as const };
        setUsers(prev => ({ ...prev, [user.username]: updatedUserInDb }));
    }
    
    // Notify admin
    const admin = (Object.values(users) as User[]).find(u => u.role === UserRole.ADMIN);
    if (admin) {
        handleAddNotification({
            userId: admin.id,
            type: 'info',
            title: 'طلب توثيق جديد',
            message: `قام التاجر ${user.name} برفع وثائق التوثيق.`,
        });
    }
  };

  const handleAddProduct = (productData: { name: string; description: string; price: number; imageUrl: string; }) => {
    if (!user || user.role !== UserRole.MERCHANT) return;

    const newProductId = `prod_${Date.now()}`;
    const newProduct: TreatmentProduct = {
      id: newProductId,
      name: productData.name,
      description: productData.description,
      price: Number(productData.price),
      merchantId: user.id,
      imageUrl: productData.imageUrl || `https://placehold.co/400x400/16a34a/FFFFFF/png?text=${encodeURIComponent(productData.name)}`,
      status: 'pending',
    };

    setProducts(prev => [newProduct, ...prev]);

    // Notify admin
    const admin = (Object.values(users) as User[]).find(u => u.role === UserRole.ADMIN);
    if (admin) {
        handleAddNotification({
            userId: admin.id,
            type: 'info',
            title: language === 'ar' ? 'منتج جديد بانتظار المراجعة' : 'New Product Pending Review',
            message: language === 'ar' ? `قام التاجر ${user.name} بإضافة منتج جديد: ${productData.name}` : `Merchant ${user.name} added a new product: ${productData.name}`,
        });
    }
  };
  
  const handleEditProduct = (productId: string, updatedData: { name: string; description: string; price: number; imageUrl: string; }) => {
    setProducts(prev => prev.map(p => (p.id === productId ? { ...p, ...updatedData } : p)));
    // In a real app, you might want to set the status back to 'pending' for re-approval
  };

  const handleDeleteProduct = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (product && user?.role === UserRole.ADMIN) {
        handleAddNotification({
            userId: product.merchantId,
            type: 'alert',
            title: language === 'ar' ? 'تم حذف منتج' : 'Product Deleted',
            message: language === 'ar' ? `تم حذف منتج من المنتجات: ${product.name}` : `One of your products has been deleted: ${product.name}`,
        });
    }
    setProducts(prev => prev.filter(p => p.id !== productId));
  };


  const handleMarkAllRead = () => {
      if (!user) return;
      setNotifications(prev => prev.map(n => {
          const isForUser = (n.userId === user.id) || (n.role === user.role);
          if (isForUser) {
              return { ...n, isRead: true };
          }
          return n;
      }));
  };

  const handleAddNotification = (notifData: Omit<Notification, 'id' | 'createdAt' | 'isRead'>) => {
    const newNotif: Notification = {
      ...notifData,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleClearAll = () => {
       if (!user) return;
      setNotifications(prev => prev.filter(n => {
          const isForUser = (n.userId === user.id) || (n.role === user.role);
          return !isForUser;
      }));
  };

  const handleUpdateProfile = (name: string, phone: string): { success: boolean; message: string } => {
    if (!user || user.role === UserRole.GUEST) return { success: false, message: 'Invalid action' };
    
    const updatedUser = { ...user, name, phone };
    setUser(updatedUser);

    const userInDb = users[user.username];
    if (userInDb) {
        const updatedUserInDb = { ...userInDb, name, phone };
        setUsers(prev => ({ ...prev, [user.username]: updatedUserInDb }));
    }

    return { success: true, message: language === 'ar' ? 'تم تحديث الملف الشخصي بنجاح!' : 'Profile updated successfully!' };
  };

  const handleUpdatePassword = (currentPassword: string, newPassword: string): { success: boolean; message: string } => {
      if (!user || user.role === UserRole.GUEST) return { success: false, message: 'Invalid action' };
      
      const userInDb = users[user.username];
      if (userInDb && userInDb.password === currentPassword) {
          const updatedUserInDb = { ...userInDb, password: newPassword };
          setUsers(prev => ({ ...prev, [user.username]: updatedUserInDb }));
          return { success: true, message: language === 'ar' ? 'تم تغيير كلمة المرور بنجاح!' : 'Password changed successfully!' };
      } else {
          return { success: false, message: language === 'ar' ? 'كلمة المرور الحالية غير صحيحة.' : 'Incorrect current password.' };
      }
  };

  const handleDeleteAccount = () => {
      if (!user || user.role === UserRole.GUEST) return;
      
      const updatedUsers = { ...users };
      delete updatedUsers[user.username];
      setUsers(updatedUsers);

      handleLogout();
  };

  const renderContent = () => {
    if (showSplash) return <SplashScreen language={language} />;
    
    if (hasSeenOnboarding === false) {
        return <OnboardingScreen language={language} onFinish={handleFinishOnboarding} />;
    }

    if (!user || activeScreen === 'auth') {
      return <AuthScreen onLogin={handleLogin} onRegister={handleRegister} language={language} setLanguage={setLanguage} />;
    }

    if (user.role === UserRole.ADMIN) {
        if (activeScreen === 'home') {
            return <AdminScreen 
                user={user} 
                users={users} 
                products={products} 
                crops={crops} 
                tips={[]} 
                diseases={diseases} 
                language={language}
                onApproveMerchant={handleApproveMerchant}
                onRejectMerchant={handleRejectMerchant}
                onDeleteUser={handleDeleteUser}
                onSuspendUser={handleSuspendUser}
                onUpdateProductStatus={handleUpdateProductStatus}
                onAddCrop={handleAddCrop}
                onEditCrop={handleEditCrop}
                onDeleteCrop={handleDeleteCrop}
                onAddDisease={handleAddDisease}
                onEditDisease={handleEditDisease}
                onDeleteDisease={handleDeleteDisease}
                onSendMessage={handleSendMessage}
                onDeleteProduct={handleDeleteProduct}
            />;
        }
    }

    if (user.role === UserRole.MERCHANT) {
        // Merchants see their dashboard instead of the regular home screen
        if (activeScreen === 'home' || activeScreen === 'shop') {
            return <MerchantScreen 
                user={user} 
                products={products} 
                orders={orders} 
                language={language} 
                onNavigate={handleNavigate}
                onAddProduct={handleAddProduct}
                onEditProduct={handleEditProduct}
                onDeleteProduct={handleDeleteProduct}
                onUploadVerification={handleUploadVerification}
            />;
        }
    }

    switch (activeScreen) {
      case 'home':
        return <HomeScreen 
          user={user} 
          onNavigate={handleNavigate} 
          language={language} 
          onAddNotification={handleAddNotification}
        />;
      case 'farmer':
        return <FarmerScreen language={language} onSaveDiagnosis={handleSaveDiagnosis} />;
      case 'shop':
         return <ShopScreen 
            language={language} 
            products={products.filter(p => p.status === 'approved')} 
            onPlaceOrder={handlePlaceOrder} 
          />;
      case 'chat':
        return <ChatBotScreen language={language} />;
      case 'tips':
        return <TipsScreen language={language} />;
      case 'diseases':
        return <DiseaseInfoScreen language={language} />;
      case 'cropInfo':
        return viewingCrop ? <CropInfoScreen crop={viewingCrop} onBack={() => handleNavigate('home')} language={language} /> : <HomeScreen user={user} onNavigate={handleNavigate} language={language} />;
      case 'history':
        const userDiagnoses = savedDiagnoses.filter(d => d.userId === user.id);
        return <HistoryScreen diagnoses={userDiagnoses} language={language} />;
      case 'notifications':
        const userNotifications = notifications.filter(n => n.userId === user.id || n.role === user.role);
        return <NotificationsScreen 
            notifications={userNotifications} 
            language={language}
            onMarkAllRead={handleMarkAllRead}
            onClearAll={handleClearAll}
        />;
      case 'profile':
         return <ProfileScreen 
                    user={user} 
                    language={language} 
                    onUpdateProfile={handleUpdateProfile}
                    onUpdatePassword={handleUpdatePassword}
                    onDeleteAccount={handleDeleteAccount}
                    onLogout={handleLogout}
                />;
      default:
        // For merchants/admins, default to their dashboard. For others, default to home.
        if (user.role === UserRole.ADMIN) return <AdminScreen user={user} users={users} products={products} crops={crops} tips={[]} diseases={diseases} language={language} onApproveMerchant={handleApproveMerchant} onRejectMerchant={handleRejectMerchant} onDeleteUser={handleDeleteUser} onSuspendUser={handleSuspendUser} onUpdateProductStatus={handleUpdateProductStatus} onAddCrop={handleAddCrop} onEditCrop={handleEditCrop} onDeleteCrop={handleDeleteCrop} onAddDisease={handleAddDisease} onEditDisease={handleEditDisease} onDeleteDisease={handleDeleteDisease} onSendMessage={handleSendMessage} onDeleteProduct={handleDeleteProduct} />;
        return user.role === UserRole.MERCHANT ? <MerchantScreen user={user} products={products} orders={orders} language={language} onNavigate={handleNavigate} onAddProduct={handleAddProduct} onEditProduct={handleEditProduct} onDeleteProduct={handleDeleteProduct} onUploadVerification={handleUploadVerification}/> : <HomeScreen user={user} onNavigate={handleNavigate} language={language} onAddNotification={handleAddNotification}/>;
    }
  };

  return (
    <div className={`min-h-screen bg-gray-50 ${language === 'ar' ? 'font-cairo' : 'font-sans'}`}>
      {user && activeScreen !== 'auth' && !showSplash && (
        <Header 
            user={user} 
            language={language} 
            onNotificationClick={() => handleNavigate('notifications')}
            onBack={handleBack}
            activeScreen={activeScreen}
            screenTitles={screenTitles[language]}
        />
      )}
      <main className={user && !showSplash ? "pt-16 pb-20" : ""}>
        {renderContent()}
      </main>
       {user && activeScreen !== 'auth' && !showSplash && <BottomNavBar activeScreen={activeScreen} onNavigate={handleNavigate} language={language} userRole={user.role} />}
       
      {modalMessage && (
          <Modal
              title={modalMessage.title}
              message={modalMessage.message}
              onClose={() => setModalMessage(null)}
              language={language}
              onConfirm={modalMessage.onConfirm}
              confirmText={modalMessage.confirmText}
          />
      )}
    </div>
  );
};

export default App;