/*
 * What each character is told when their campaign begins, in the spring of 1900: what their office is
 * responsible for, and what is happening around them. A character with two offices has one situation.
 */
(() => {
  window.CONTENT.welcomes = {
    // By office. `nations` is for where the office is about something else
    duties: {
      'Head of State': { usual: 'choosing your ministers and keeping their loyalty, deciding between war and peace, and settling the matters that land on your desk' },
      'Head of Government': {
        usual: 'winning votes for your bills, keeping the parties on your side, and holding the country together',
        nations: {
          austria: 'winning votes for your bills, keeping the peoples of the monarchy content, and holding the country together',
          germany: 'bringing your bills through the Reichstag, keeping the parties on your side, and holding the Empire together',
          ottoman: 'issuing edicts, keeping gold in the Treasury, and holding back the Young Turks'
        }
      },
      'Head of the Army': { usual: 'giving the armies their orders, sending them new units, and asking the Head of State for war when the time is right' },
      'Chief of Staff of the Army': { usual: 'preparing the war plans, calling up men, and mobilizing the army before it is too late' },
      'Foreign Minister': { usual: 'pursuing the nation’s ambitions abroad, making alliances, and drawing up the terms of peace' },
      'Armaments Minister': { usual: 'dividing the nation’s industry, giving production directives, and keeping the army supplied with men and trains' },
      'Head of the Navy': { usual: 'building warships, commanding the fleets, and trying for new inventions' }
    },

    situations: {
      // Austria-Hungary
      'Franz Joseph I': 'You have ruled for more than 50 years, and lost your wife to an assassin only two years ago. Czechs and Germans are at each other’s throats in Bohemia, and Budapest wants more with every year. Your heir, Franz Ferdinand, insists on marrying a countess whom your court thinks far beneath him.',
      'Ernest von Koerber': 'You have been in office for a few months only. The quarrel between Czechs and Germans over language has brought the parliament in Vienna to a standstill, and your predecessors fell over it one after the other. You hope that railways, canals and factories can unite what politics divides.',
      'Edmund von Krieghammer': 'The army is the one thing that all the peoples of the monarchy share, but it takes in too few recruits. Parliament in Budapest wants Hungarian words of command before it grants more. To the south, the Balkans are never quiet for long.',
      'Friedrich von Beck-Rzikowsky': 'You have led the General Staff since 1881. Russia has far more men than you, just across the border of Galicia, and Serbia lies to the south. Italy is an ally on paper, but few of your officers would turn their backs on it.',
      'Agenor Gołuchowski': 'Three years ago you agreed with Russia to leave the Balkans as they are, and the peace has held. But Ottoman rule in Macedonia is crumbling, and Serbia is restless. Bosnia has been under your administration since 1878, and still belongs to the Sultan by law.',
      'Alfred von Kropatschek': 'France has a field gun that fires faster than anything you have, and every army in Europe is trying to catch up. The Škoda works in Pilsen could help, if there were money. Your industry is small for an empire of 47 million, and everybody wants a share of it.',
      'Hermann von Spaun': 'From Pola you watch over the Adriatic with a small fleet. New battleships are being built at last, but every crown for them has to be won from two parliaments that look to the land. Across the water lies Italy, an ally with a larger navy than yours.',

      // Great Britain
      'Queen Victoria': 'You are 80 years old, and have reigned for almost 63 of them. Your soldiers are fighting the Boers in South Africa. After the defeats of the winter, Ladysmith has been relieved, and the country cheers again. Abroad, much of Europe is on the side of the Boers.',
      'Lord Salisbury': 'The war against the Boers began badly, and has turned at last: Ladysmith is relieved, and Bloemfontein has fallen. Much of Europe is against you, and Britain has no allies. Some of your colleagues want to end this isolation, and look to Berlin. You are not so sure.',
      'Lord Wolseley': 'The Boers have shown that the army was not ready for a modern war. The newspapers blame the War Office, and you, for the defeats of December. Lord Roberts is now marching on Pretoria, while you have to find the men to replace the fallen, and defend these islands with what is left.',
      'Sir Evelyn Wood': 'Almost the whole regular army has gone to South Africa, and volunteers are following it. At home there is little left but recruits and reservists. Britain has no general staff to plan its wars, and many now ask why.',
      'Sir Henry Brackenbury': 'When the war in South Africa began, you found the stores almost empty. Guns, shells and rifles are leaving for the Cape faster than they can be made. You have told the government plainly what it would cost to be ready the next time.',
      'Lord Walter Kerr': 'Your navy is the largest in the world, and meant to equal the next two together. But in Berlin, the Reichstag is debating a bill to double the German battle fleet. Britain can send an army to South Africa only because nobody can challenge it at sea.',

      // France
      'Émile Loubet': 'Visitors from all over the world are coming to Paris for the great Exhibition. Behind the lights, the country is still divided: Captain Dreyfus was pardoned last autumn, but not cleared. You were elected in the middle of that storm, and a nobleman has struck you with his cane at the races.',
      'Pierre Waldeck-Rousseau': 'You lead a cabinet in which a socialist sits beside a general, to save the Republic from its enemies. The Dreyfus Affair is cooling, and you want to close it with an amnesty. While the Exhibition fills Paris, you are preparing a law that will bring the religious orders under control.',
      'Édouard Jamont': 'If war comes, you will lead the armies of France against Germany, which has more men every year. Alsace and Lorraine are not forgotten. But the Dreyfus Affair has turned half the country against its officers, and the government wants to decide who is promoted.',
      'Alfred Delanne': 'The General Staff has lost much of its good name in the Dreyfus Affair: its officers forged papers to keep an innocent man in prison. You took over last September. Across the Rhine, Count Schlieffen is at work on his plans, and you need one of your own, together with Russia.',
      'Théophile Delcassé': 'Two years ago, France had to give way to Britain at Fashoda. You want it never to stand alone again. The alliance with Russia is firm, Italy may be won over, and one day perhaps even Britain. Morocco is the prize that you have in mind.',
      'General Deloye': 'Your 75 mm gun can fire 15 shells a minute or more without moving from its place, and no other army has anything like it. The secret will not last. The arsenals have to equip every battery before Germany understands what it is facing.',
      'Jean-Marie de Lanessan': 'Fashoda has shown that the fleet could not have faced the British. Your admirals have quarreled for years over whether to build battleships or swarms of torpedo boats. You are bringing a large program before parliament, and the yards are also trying out submarines.',

      // Germany
      'Wilhelm II': 'Germany is young, rich and growing, and you want the world to notice. The Reichstag is debating a bill that would double your battle fleet. Your grandmother, Queen Victoria, is fighting the Boers, for whom your people cheer. Your friends wonder what you will say next.',
      'Prince Hohenlohe': 'You are 81 years old, and the Emperor often forgets to tell you what he has decided. The bill to double the fleet is before the Reichstag, and the Center Party will name its price. The landowners want tariffs on grain, and the Social Democrats grow with every election.',
      'Heinrich von Goßler': 'You answer for the army in front of the Reichstag, but the Emperor makes the decisions, and his Military Cabinet does not always tell you. Germany lies between France and Russia, who are allies. And this year, all the money seems to go to the navy.',
      'Alfred von Schlieffen': 'France and Russia are allies, and in a war Germany would have to fight both. Russia is vast, but slow. So you want to throw almost everything against France first, and beat it in a few weeks. It can only work if every train runs on time.',
      'Bernhard von Bülow': 'Germany has just won a part of Samoa, and you have promised the nation its place in the sun. While Britain is busy in South Africa, your hands are free. You want to stay on good terms with London and St. Petersburg, and be bound to neither. Everybody expects you to be Chancellor soon.',
      'Friedrich Alfred Krupp': 'Tens of thousands of people work for you, in the steelworks of Essen and the shipyard in Kiel. If the Reichstag passes the bill for a larger fleet, its guns and its armor will come from you. But the French have a new field gun, and the army is asking why it does not have a better one.',
      'Alfred von Tirpitz': 'Your second Navy Law is before the Reichstag: it would double the battle fleet. Anger at the British, who stopped German mail steamers off Africa this winter, has helped you a great deal. You need years of peace to build these ships, before Britain sees the danger.',

      // Russia
      'Nicholas II': 'You swore to hand down the power of your father undiminished. But students are on strike, Finland is angry over its lost rights, and the workers of the new factories are listening to revolutionaries. In the east, the Trans-Siberian Railway is nearing the Pacific, and bringing you closer to Japan.',
      'Ivan Durnovo': 'You preside over ministers who report to the Tsar one by one, and keep their quarrels to themselves. Witte, the Minister of Finance, builds railways and factories with French money. The villages are poor, the students restless, and few dare to tell the Tsar.',
      'Aleksey Kuropatkin': 'You have the largest army in Europe, and the longest borders to guard. Germany and Austria-Hungary could mobilize long before you. Some at court dream of Manchuria and Korea. You would rather keep your soldiers, and your money, in the west.',
      'Viktor Sakharov': 'In a war, millions of men would have to travel for weeks to reach the front. France, your ally, keeps asking how soon you could march on Germany. There are too few railways in Poland, and the new line through Siberia still has gaps.',
      'Mikhail Muravyov': 'You invited the powers to The Hague last year to speak of peace, and two years ago you took Port Arthur from China. Now there are reports of unrest against foreigners in northern China. In the Balkans, your agreement with Austria-Hungary still holds.',
      'Grand Duke Michael': 'You have been in charge of the artillery since the days of muzzle-loaders. Now the Putilov works have a field gun that fires as fast as the French one, and thousands of them are needed. Your own years are beginning to tell, and the factories are slow.',
      'Grand Duke Alexei': 'Your navy has to watch over three seas that are far apart: the Baltic, the Black Sea and the Pacific. Port Arthur is its new base in the east. Japan is buying some of the best battleships in the world from British yards, and it is not hiding whom they are for.',

      // Italy
      'Umberto I': 'Two years ago, soldiers fired on the crowds in Milan, where people were protesting over the price of bread, and you decorated their general. Many have not forgiven you. Parliament is in uproar, and the anarchists have already tried to kill you twice.',
      'Luigi Pelloux': 'You wanted to limit strikes, meetings and newspapers, and tried it by decree when the Chamber talked your laws to death. Now the left has walked out of the hall. You may have to call an election, and you are a general, not a campaigner.',
      'Coriolano Ponza di San Martino': 'You have been in office for a few days only. Four years after the defeat at Adwa, the army still has to win back its confidence, and the Treasury wants to spend less on it. At home, soldiers are sent against strikers more often than they train.',
      'Tancredi Saletta': 'By treaty, you would send an army across the Alps to the Rhine, to fight France at the side of Germany. But the coasts are long and open, and the railways run along the sea. And many Italians think that the true enemy sits in Vienna, in Trento and Trieste.',
      'Emilio Visconti Venosta': 'You were Foreign Minister when Italy was young, and have been called back after the disaster in Ethiopia. You have ended the trade war with France. Now Paris has its eyes on Morocco, and you have yours on Tripoli. The Triple Alliance still binds you to Berlin and Vienna.',
      'Achille Afan de Rivera': 'Many of your guns are from another age, and the French have made even the new ones look old. Italy has little coal and little iron, and buys much of what it needs abroad. Every lira that you ask for is fought over in parliament.',
      'Giovanni Bettolo': 'Italy once had some of the most powerful battleships in the world, and has since fallen behind. Its coasts can be reached from every side, and France is building at Toulon. Austria-Hungary is an ally, but you keep an eye on Pola all the same.',

      // Ottoman Empire
      'Abdul Hamid II': 'From Yıldız Palace, with its spies and telegraphs, you hold together an empire that others call the Sick Man of Europe. Foreign bankers collect a part of your taxes, and the Young Turks write against you from Paris, joined by your own brother-in-law. You dream of a railway to the holy cities, paid for by the faithful.',
      'Halil Rifat Pasha': 'You carry the seal of the Grand Vizier, but the palace decides. Much of what the Empire earns goes to its foreign creditors before you see it. Bands are at large in Macedonia, and in secret the Young Turks win over more officers and students every month.',
      'Mehmed Rıza Pasha': 'The army beat the Greeks three years ago, and German officers have trained it well. But its pay comes late, and it has to hold borders from Albania to Yemen. In the cafés of the garrisons, young officers whisper about a constitution.',
      'Edhem Pasha': 'You led the army that beat Greece in 1897, and the powers then took most of the prize away again: Crete is lost in all but name. Now you have to plan for what may come next, on the Bulgarian border, or in the Caucasus, where Russia is waiting.',
      'Ahmed Tevfik Pasha': 'Every great power says that it wants to save the Empire, and each has a piece of it in mind. Britain sits in Egypt, and has an agreement with the Sheikh of Kuwait. Germany is friendlier, and wants to build a railway to Baghdad. Your task is to let none of them become too strong.',
      'Mustafa Zeki Pasha': 'The Empire buys its best rifles and guns in Germany, as it can make few of them itself. At Tophane you have the workshops, and very little money. You also run the military schools, and the Sultan wants to know what the cadets are reading.',
      'Hasan Hüsnü Pasha': 'The ironclads of Sultan Abdülaziz were once among the largest fleets in the world. For twenty years they have lain in the Golden Horn, as the Sultan does not trust his navy. In the war of 1897 they could hardly sail. You know it better than anyone, and so do the Greeks.',

      // Spain
      'Maria Christina': 'You rule for your son, who will be of age in two years. In 1898 Spain lost Cuba, Puerto Rico and the Philippines in a few months. The country is asking who was to blame, and you have to hand over a throne that still stands.',
      'Francisco Silvela': 'You have called Spain a country without a pulse, after the disaster of 1898, and want to wake it up. Your government is raising taxes to pay for the lost war, and shopkeepers are refusing to pay them. In Catalonia, more and more people want to run their own affairs.',
      'Marcelo Azcárraga': 'The army has come home from Cuba and the Philippines, beaten, sick and with far too many officers. Their pay eats up most of your budget, and little is left for guns. They are bitter, and they do not like what the newspapers write.',
      'Valeriano Weyler': 'In Cuba you herded the villagers into camps, and half the world called you a butcher. In Spain, many think that you could have won if you had not been called back. The colonies are gone. What remains is Morocco, across the strait, and an army without a plan.',
      'Salvador Díaz Ordóñez': 'Your guns defend the coasts of Spain, and some of them fired on the Americans at Santiago. The foundry at Trubia does good work, but it is small and slow. Foreign firms are offering quick-firing guns that you would rather build yourself.',
      'José Gómez-Imaz': 'Two squadrons went down in 1898, at Manila and Santiago, and there is little left to command. Some in parliament ask why Spain still needs a navy at all. You have a few ships, old dockyards, and two seas to guard.'
    }
  };
})();
