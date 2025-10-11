import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { fr } from 'date-fns/locale';

export function WelcomeCard() {
  const currentHour = new Date().getHours();
  let greeting = "Bonjour";
  
  if (currentHour < 12) {
    greeting = "Bonjour";
  } else if (currentHour < 18) {
    greeting = "Bon après-midi";
  } else {
    greeting = "Bonsoir";
  }

  return (
    <Card className="shadow-sm border-primary/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl">
          {greeting}, Dr. Ikram 👋
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">
          {format(new Date(), "EEEE d MMMM yyyy", { locale: fr })}
        </p>
        <div className="mt-4 p-3 bg-primary/5 rounded-lg border border-primary/10">
          <p className="text-sm text-muted-foreground">
            "La santé bucco-dentaire est la porte d'entrée vers une bonne santé générale."
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
