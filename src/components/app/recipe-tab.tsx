"use client";

import { useState, useEffect, useCallback } from 'react';
import { suggestRecipeFromImage, SuggestRecipeFromImageOutput } from '@/ai/flows/suggest-recipe-from-image';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '../ui/skeleton';
import { ChefHat, List, Pin, RefreshCcw, AlertTriangle, Utensils } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { Button } from '../ui/button';

type RecipeTabProps = {
  imageDataUri: string;
};

export default function RecipeTab({ imageDataUri }: RecipeTabProps) {
  const [result, setResult] = useState<SuggestRecipeFromImageOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const getRecipe = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const output = await suggestRecipeFromImage({ dishPhotoDataUri: imageDataUri });
      if (output.recipes && output.recipes.length > 0) {
        setResult(output);
      } else {
        setResult(null);
      }
    } catch (err: any) {
      console.error("Failed to suggest recipe:", err);
      const isQuotaError = err.message?.includes('429') || err.message?.includes('Quota');
      const errorMsg = isQuotaError 
        ? 'Hệ thống đang bận do vượt quá giới hạn yêu cầu. Thử lại sau ít phút.' 
        : 'Không thể nhận diện món ăn hoặc tìm công thức.';
      
      setError(errorMsg);
      toast({
        variant: 'destructive',
        title: isQuotaError ? 'Giới hạn yêu cầu' : 'Lỗi hệ thống',
        description: errorMsg,
      });
    } finally {
      setIsLoading(false);
    }
  }, [imageDataUri, toast]);

  useEffect(() => {
    getRecipe();
  }, [getRecipe]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-3/4 rounded-lg" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-destructive/5 rounded-xl border border-destructive/20 text-center space-y-4">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <p className="text-sm font-medium text-destructive">{error}</p>
        <Button variant="outline" size="sm" onClick={getRecipe} className="gap-2">
          <RefreshCcw className="h-4 w-4" />
          Thử lại
        </Button>
      </div>
    );
  }

  if (!result || result.recipes.length === 0) {
    return (
      <div className="text-center p-12 border border-dashed rounded-xl space-y-4">
        <Utensils className="h-12 w-12 mx-auto opacity-10" />
        <p className="text-muted-foreground text-sm">Không tìm thấy món ăn nào trong ảnh. Hãy thử chụp cận cảnh món ăn hơn nhé!</p>
        <Button variant="outline" size="sm" onClick={getRecipe}>Thử lại</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <Accordion type="single" collapsible className="w-full space-y-3" defaultValue="item-0">
        {result.recipes.map((recipe, index) => (
          <AccordionItem value={`item-${index}`} key={index} className="border rounded-xl px-4 bg-card shadow-sm hover:shadow-md transition-shadow">
            <AccordionTrigger className="hover:no-underline">
              <h3 className="font-semibold text-lg flex items-center text-primary">
                <ChefHat className="h-5 w-5 mr-2" />
                {recipe.recipeName}
              </h3>
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-6 text-sm pt-2 pb-4">
                <div className="animate-in slide-in-from-top-1 duration-300">
                  <h4 className="font-semibold text-sm flex items-center mb-3 text-muted-foreground uppercase tracking-wider">
                    <List className="h-4 w-4 mr-2" />
                    NGUYÊN LIỆU
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-secondary/30 p-4 rounded-xl border border-primary/5">
                    {recipe.ingredients.map((ingredient, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/40 shrink-0" />
                        {ingredient}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="animate-in slide-in-from-top-2 duration-400">
                  <h4 className="font-semibold text-sm flex items-center mb-3 text-muted-foreground uppercase tracking-wider">
                    <Pin className="h-4 w-4 mr-2" />
                    CÁCH CHẾ BIẾN
                  </h4>
                  <div className="bg-background border p-4 rounded-xl leading-relaxed whitespace-pre-wrap">
                    {recipe.instructions}
                  </div>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <div className="flex justify-center pt-2">
        <Button variant="ghost" size="sm" onClick={getRecipe} className="text-xs text-muted-foreground">
          <RefreshCcw className="h-3 w-3 mr-1" /> Nhận diện lại
        </Button>
      </div>
    </div>
  );
}
