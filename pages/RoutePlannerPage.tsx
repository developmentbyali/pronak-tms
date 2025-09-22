import React, { useState } from 'react';
import Card, { CardBody } from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { SparklesIcon, UserIcon } from '../components/icons';
import { getRoutePlan } from '../services/gemini';

interface ChatMessage {
    sender: 'user' | 'ai';
    text: string;
}

const RoutePlannerPage: React.FC = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = { sender: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const aiResponse = await getRoutePlan(input);
            const aiMessage: ChatMessage = { sender: 'ai', text: aiResponse };
            setMessages(prev => [...prev, aiMessage]);
        } catch (error) {
            console.error("Error fetching route plan:", error);
            const errorMessage: ChatMessage = { sender: 'ai', text: 'Üzgünüm, bir hata oluştu. Lütfen tekrar deneyin.' };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };
    
    // A simple markdown-to-HTML converter
    const renderMarkdown = (text: string) => {
        // Bold: **text** -> <strong>text</strong>
        text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // Italic: *text* -> <em>text</em>
        text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // Newlines to <br>
        text = text.replace(/\n/g, '<br />');
        return <div dangerouslySetInnerHTML={{ __html: text }} />;
    };

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
                <SparklesIcon className="h-8 w-8 mr-3 text-primary-500" />
                AI Rota Planlayıcı
            </h1>
            <Card className="h-[75vh] flex flex-col">
                <CardBody className="flex-grow overflow-y-auto p-6 space-y-4">
                    {messages.length === 0 && (
                        <div className="text-center text-gray-500 dark:text-gray-400">
                            Rota planlamak için bir soru sorun. Örneğin: "İstanbul'dan Ankara'ya bir kamyon rotası oluştur."
                        </div>
                    )}
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : ''}`}>
                            {msg.sender === 'ai' && (
                                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-500 text-white flex items-center justify-center">
                                    <SparklesIcon className="h-6 w-6" />
                                </div>
                            )}
                            <div className={`max-w-xl p-4 rounded-lg ${msg.sender === 'user' ? 'bg-blue-100 dark:bg-blue-900' : 'bg-gray-100 dark:bg-gray-700'}`}>
                                <div className="prose prose-sm dark:prose-invert max-w-none text-gray-800 dark:text-gray-200">
                                    {renderMarkdown(msg.text)}
                                </div>
                            </div>
                             {msg.sender === 'user' && (
                                <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
                                    <UserIcon className="h-6 w-6" />
                                </div>
                            )}
                        </div>
                    ))}
                    {isLoading && (
                         <div className="flex items-start gap-3">
                             <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-500 text-white flex items-center justify-center">
                                <SparklesIcon className="h-6 w-6 animate-pulse" />
                             </div>
                             <div className="max-w-xl p-4 rounded-lg bg-gray-100 dark:bg-gray-700">
                                <span className="italic text-gray-500 dark:text-gray-400">AI düşünüyor...</span>
                             </div>
                         </div>
                    )}
                </CardBody>
                <div className="p-4 border-t dark:border-gray-700">
                    <form onSubmit={handleSendMessage} className="flex items-center gap-4">
                        <Input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Bir rota isteği girin..."
                            className="flex-grow"
                            disabled={isLoading}
                        />
                        <Button type="submit" disabled={isLoading || !input.trim()}>
                            Gönder
                        </Button>
                    </form>
                </div>
            </Card>
        </div>
    );
};

export default RoutePlannerPage;