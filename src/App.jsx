import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { UploadProvider } from './context/UploadContext';
import { FileProvider } from './context/FileContext';
import { AiPanelProvider } from './context/AiPanelContext';
import { TagsProvider } from './context/TagsContext';
import AppRouter from './routes/AppRouter';
import GlobalProgressBar from './components/common/GlobalProgressBar';
import AppToaster from './components/ui/AppToaster';
import DialogHost from './components/ui/DialogHost';

export default function App() {
    return (
        <BrowserRouter>
            <LanguageProvider>
                <AuthProvider>
                    {/* UploadProvider phải nằm ngoài FileProvider vì FileProvider gọi useUpload() */}
                    <UploadProvider>
                        <FileProvider>
                            <AiPanelProvider>
                                {/* Nhãn nằm trong FileProvider để cập nhật trực tiếp danh sách tệp. */}
                                <TagsProvider>
                                    <AppToaster />
                                    <DialogHost />
                                    <GlobalProgressBar />
                                    <AppRouter />
                                </TagsProvider>
                            </AiPanelProvider>
                        </FileProvider>
                    </UploadProvider>
                </AuthProvider>
            </LanguageProvider>
        </BrowserRouter>
    );
}
